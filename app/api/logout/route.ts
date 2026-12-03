import { NextResponse } from 'next/server';
import { clearSessionCookies } from '@/lib/session';

export async function POST() {
  const response = NextResponse.json({ message: 'Logged out successfully' });
  clearSessionCookies(response);
  return response;
}
