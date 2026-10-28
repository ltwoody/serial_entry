import { NextResponse } from 'next/server';

export async function POST() {
  const response = NextResponse.json({ message: 'Logged out successfully' });

  const cookieClearOptions = {
    path: '/',
    expires: new Date(0),
    maxAge: 0,
    httpOnly: false,
    sameSite: 'lax' as const,
    secure: false,
  };

  // Clear all three cookies set by the login route
  response.cookies.set('auth', '', { ...cookieClearOptions, httpOnly: true });
  response.cookies.set('user', '', cookieClearOptions);
  response.cookies.set('role', '', cookieClearOptions);

  return response;
}
