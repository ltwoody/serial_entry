// app/api/me/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { sessionFrom } from '@/lib/session';

export async function GET(req: NextRequest) {
  const session = await sessionFrom(req);
  if (!session) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }
  return NextResponse.json({ username: session.username, role: session.role });
}
