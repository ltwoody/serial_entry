import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { appOrigin, ssoConfiguration, ssoEmail } from '@/lib/cpw-sso';
import { setSessionCookies } from '@/lib/session';

export const dynamic = 'force-dynamic';

function redirectTo(path: string, req: NextRequest) {
  let base: string;
  try { base = appOrigin(); } catch { base = req.nextUrl.origin; }
  const res = NextResponse.redirect(new URL(path, base), 302);
  res.headers.set('Cache-Control', 'private, no-store');
  res.headers.set('Referrer-Policy', 'no-referrer');
  return res;
}

export async function GET(req: NextRequest) {
  try {
    const config = ssoConfiguration();
    const params = req.nextUrl.searchParams;
    const code = params.get('code') ?? '';
    const state = params.get('state') ?? undefined;
    if (params.get('error') || !code || code.length > 4096 || (state && state.length > 256)) throw new Error('Invalid callback');

    const email = await ssoEmail(config, code, state);

    // Link to exactly one existing local user by email (case-insensitive). SSO never creates users or changes roles.
    const users = await prisma.user.findMany({
      where: { email: { equals: email, mode: 'insensitive' } },
      select: { username: true, role: true },
      take: 2,
    });
    if (users.length !== 1) throw new Error(users.length ? 'SSO email matches more than one user' : 'SSO user not linked to a local account');

    const res = redirectTo('/', req);
    await setSessionCookies(res, { username: users[0].username, role: users[0].role ?? '' });
    return res;
  } catch (error) {
    // Reason only: never codes, tokens or profile data.
    console.warn('[cpw-sso] callback failed:', error instanceof Error ? error.message.slice(0, 200) : 'unknown');
    const reason = error instanceof Error && error.message.startsWith('SSO user not linked') ? 'notlinked' : 'failed';
    return redirectTo(`/login?ssoError=${reason}`, req);
  }
}
