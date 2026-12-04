import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET() {
  const patterns = await prisma.emailPattern.findMany({ orderBy: { created_at: 'desc' } });
  return NextResponse.json(patterns);
}

export async function POST(req: NextRequest) {
  const { name, subject, body } = await req.json();
  if (!name || !subject || !body)
    return NextResponse.json({ message: 'name, subject and body are required' }, { status: 400 });
  try {
    const pattern = await prisma.emailPattern.create({ data: { name, subject, body } });
    return NextResponse.json(pattern);
  } catch {
    return NextResponse.json({ message: 'Pattern name already exists' }, { status: 409 });
  }
}

export async function PUT(req: NextRequest) {
  const { id, name, subject, body } = await req.json();
  if (!id || !name || !subject || !body)
    return NextResponse.json({ message: 'id, name, subject and body are required' }, { status: 400 });
  try {
    const pattern = await prisma.emailPattern.update({ where: { id: Number(id) }, data: { name, subject, body } });
    return NextResponse.json(pattern);
  } catch {
    return NextResponse.json({ message: 'Pattern name already exists' }, { status: 409 });
  }
}

export async function DELETE(req: NextRequest) {
  const { id } = await req.json();
  await prisma.emailPattern.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
