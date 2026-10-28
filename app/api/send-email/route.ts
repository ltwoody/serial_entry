import { NextRequest } from 'next/server';
import nodemailer from 'nodemailer';
import * as XLSX from 'xlsx';

export async function POST(req: NextRequest) {
  const formData = await req.formData();
  const file = formData.get('file') as File;
  const subject = formData.get('subject') as string;
  const body = formData.get('body') as string;
  const emailColumn = formData.get('emailColumn') as string;

  if (!file || !subject || !body || !emailColumn) {
    return new Response(JSON.stringify({ message: 'Missing required fields' }), { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const workbook = XLSX.read(buffer, { type: 'buffer', cellDates: true });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);

  const batchLimit = parseInt(process.env.SMTP_BATCH_LIMIT || '249');
  const toSend = rows.slice(0, batchLimit);

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: false,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });

  const stream = new ReadableStream({
    async start(controller) {
      const enc = new TextEncoder();

      // Send total count first
      controller.enqueue(enc.encode(JSON.stringify({ type: 'total', total: toSend.length }) + '\n'));

      for (let i = 0; i < toSend.length; i++) {
        const row = toSend[i];
        const email = String(row[emailColumn] ?? '').trim();

        if (!email) {
          controller.enqueue(enc.encode(JSON.stringify({ type: 'result', row: i + 1, email: '', status: 'error', error: 'Empty email' }) + '\n'));
          continue;
        }

        const resolvedSubject = subject.replace(/\{\{(\w+)\}\}/g, (_, col) => String(row[col] ?? ''));
        const resolvedBody = body.replace(/\{\{(\w+)\}\}/g, (_, col) => String(row[col] ?? ''));

        try {
          await transporter.sendMail({
            from: `"${process.env.SMTP_FROM_NAME}" <${process.env.SMTP_USER}>`,
            to: email,
            subject: resolvedSubject,
            html: resolvedBody,
          });
          controller.enqueue(enc.encode(JSON.stringify({ type: 'result', row: i + 1, email, status: 'sent' }) + '\n'));
        } catch (err: unknown) {
          controller.enqueue(enc.encode(JSON.stringify({ type: 'result', row: i + 1, email, status: 'error', error: err instanceof Error ? err.message : String(err) }) + '\n'));
        }

        await new Promise((r) => setTimeout(r, 1200));
      }

      controller.enqueue(enc.encode(JSON.stringify({ type: 'done' }) + '\n'));
      controller.close();
    },
  });

  return new Response(stream, {
    headers: { 'Content-Type': 'application/x-ndjson', 'Cache-Control': 'no-cache' },
  });
}
