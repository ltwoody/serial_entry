// app/api/import-jobs/route.ts
// Accepts a CSV or XLSX file and bulk-inserts rows into the serial_job table.
// Validates required columns and skips duplicate serial_numbers (reports them).

import { NextResponse } from 'next/server';
import { parse } from 'csv-parse/sync';
import * as xlsx from 'xlsx';
import { prisma } from '@/lib/prisma';
import { v4 as uuidv4 } from 'uuid';

// Columns that must exist in the uploaded file
const REQUIRED_COLUMNS = ['serial_number'];

// All recognised columns (anything else is ignored)
const KNOWN_COLUMNS = [
  'serial_number',
  'replace_serial',
  'received_date',
  'supplier',
  'date_receipt',
  'brand_name',
  'product_code',
  'product_name',
  'job_no',
  'condition',
  'remark',
  'count_round',
  'replace_code',
  'replace_product',
];

interface RawRow {
  [key: string]: string | number | Date | null | undefined;
}

function parseOptionalDate(value: string | number | Date | null | undefined): Date | null {
  if (value === null || value === undefined || value === '') return null;

  // xlsx may return a JS Date already (when cellDates: true)
  if (value instanceof Date) return isNaN(value.getTime()) ? null : value;

  // Numeric Excel serial date
  if (typeof value === 'number') {
    const d = xlsx.SSF.parse_date_code(value);
    if (d) return new Date(d.y, d.m - 1, d.d);
    return null;
  }

  const d = new Date(String(value));
  return isNaN(d.getTime()) ? null : d;
}

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    let rows: RawRow[] = [];

    if (file.name.toLowerCase().endsWith('.csv')) {
      const text = buffer.toString('utf-8');
      rows = parse(text, { columns: true, skip_empty_lines: true, trim: true });
    } else if (
      file.name.toLowerCase().endsWith('.xlsx') ||
      file.name.toLowerCase().endsWith('.xls')
    ) {
      const workbook = xlsx.read(buffer, { type: 'buffer', cellDates: true });
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      rows = xlsx.utils.sheet_to_json<RawRow>(sheet, { defval: null });
    } else {
      return NextResponse.json({ error: 'Unsupported file type. Use .csv, .xlsx or .xls' }, { status: 400 });
    }

    if (rows.length === 0) {
      return NextResponse.json({ error: 'File is empty or has no data rows' }, { status: 400 });
    }

    // Validate required columns
    const headers = Object.keys(rows[0]).map((h) => h.trim().toLowerCase());
    const missingCols = REQUIRED_COLUMNS.filter((c) => !headers.includes(c));
    if (missingCols.length > 0) {
      return NextResponse.json(
        { error: `Missing required column(s): ${missingCols.join(', ')}` },
        { status: 400 }
      );
    }

    // Normalise row keys to lowercase
    const normalised: RawRow[] = rows.map((row) => {
      const out: RawRow = {};
      for (const [k, v] of Object.entries(row)) {
        out[k.trim().toLowerCase()] = v;
      }
      return out;
    });

    // Filter out rows with empty serial_number
    const valid = normalised.filter((r) => r['serial_number'] && String(r['serial_number']).trim() !== '');

    if (valid.length === 0) {
      return NextResponse.json({ error: 'No valid rows found (serial_number is empty in all rows)' }, { status: 400 });
    }

    // Check for duplicates already in DB
    const serialNumbers = valid.map((r) => String(r['serial_number']).trim());
    const existing = await prisma.serialJob.findMany({
      where: { serial_number: { in: serialNumbers } },
      select: { serial_number: true },
    });
    const existingSet = new Set(existing.map((e) => e.serial_number));
    const skipped = serialNumbers.filter((s) => existingSet.has(s));
    const toInsert = valid.filter((r) => !existingSet.has(String(r['serial_number']).trim()));

    if (toInsert.length === 0) {
      return NextResponse.json({
        message: 'No new records to insert — all serial numbers already exist.',
        inserted: 0,
        skipped: skipped.length,
        skippedSerials: skipped,
      });
    }

    // Build insert data
    const insertData = toInsert.map((row) => {
      const serialNumber = String(row['serial_number']).trim();
      return {
        rowuid: uuidv4(),
        u_id: uuidv4(),
        serial_number: serialNumber,
        replace_serial: row['replace_serial'] ? String(row['replace_serial']) : null,
        received_date: parseOptionalDate(row['received_date']),
        supplier: row['supplier'] ? String(row['supplier']) : null,
        date_receipt: parseOptionalDate(row['date_receipt']),
        brand_name: row['brand_name'] ? String(row['brand_name']) : null,
        product_code: row['product_code'] ? String(row['product_code']) : null,
        product_name: row['product_name'] ? String(row['product_name']) : null,
        job_no: row['job_no'] ? String(row['job_no']) : null,
        condition: row['condition'] ? String(row['condition']) : null,
        remark: row['remark'] ? String(row['remark']) : null,
        count_round: row['count_round'] !== null && row['count_round'] !== undefined && row['count_round'] !== ''
          ? Number(row['count_round'])
          : null,
        replace_code: row['replace_code'] ? String(row['replace_code']) : null,
        replace_product: row['replace_product'] ? String(row['replace_product']) : null,
        create_by: 'import',
      };
    });

    // Insert in batches of 500 to avoid DB limits
    const BATCH = 500;
    let totalInserted = 0;
    for (let i = 0; i < insertData.length; i += BATCH) {
      const batch = insertData.slice(i, i + BATCH);
      const result = await prisma.serialJob.createMany({
        data: batch,
        skipDuplicates: true,
      });
      totalInserted += result.count;
    }

    return NextResponse.json({
      message: `Import complete.`,
      inserted: totalInserted,
      skipped: skipped.length + (toInsert.length - totalInserted),
      skippedSerials: skipped,
      knownColumns: KNOWN_COLUMNS,
    });
  } catch (err) {
    console.error('Import jobs error:', err);
    if (err instanceof Error) {
      return NextResponse.json({ error: err.message }, { status: 500 });
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
