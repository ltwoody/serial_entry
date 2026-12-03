// Signed session cookie (HMAC-SHA256 via Web Crypto, so it runs in both Edge middleware and Node routes).
// The `auth` cookie holds base64url(JSON payload).base64url(signature). The server trusts only this cookie;
// the readable `user` / `role` cookies are kept for UI display and are never used for authorization.
import type { NextResponse } from 'next/server';

export const SESSION_COOKIE = 'auth';
export const SESSION_MAX_AGE = 60 * 60 * 12; // 12 hours

export type Session = { username: string; role: string };
type Payload = { u: string; r: string; exp: number };

const encoder = new TextEncoder();

function b64url(bytes: Uint8Array) {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function fromB64url(value: string) {
  const bin = atob(value.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(bin, c => c.charCodeAt(0));
}

let keyPromise: Promise<CryptoKey> | undefined;
function key() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error('SESSION_SECRET must be set (at least 32 characters)');
  keyPromise ??= crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
  return keyPromise;
}

export async function signSession(session: Session) {
  const payload: Payload = { u: session.username, r: session.role, exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE };
  const body = b64url(encoder.encode(JSON.stringify(payload)));
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', await key(), encoder.encode(body)));
  return `${body}.${b64url(sig)}`;
}

export async function verifySession(token: string | undefined): Promise<Session | null> {
  if (!token) return null;
  const [body, sig, extra] = token.split('.');
  if (!body || !sig || extra !== undefined) return null;
  try {
    const ok = await crypto.subtle.verify('HMAC', await key(), fromB64url(sig), encoder.encode(body));
    if (!ok) return null;
    const payload = JSON.parse(new TextDecoder().decode(fromB64url(body))) as Payload;
    if (typeof payload.u !== 'string' || typeof payload.r !== 'string' || typeof payload.exp !== 'number') return null;
    if (payload.exp < Date.now() / 1000) return null;
    return { username: payload.u, role: payload.r };
  } catch {
    return null;
  }
}

const cookieBase = () => ({ path: '/', sameSite: 'lax' as const, secure: process.env.COOKIE_SECURE === 'true' });

export async function setSessionCookies(response: NextResponse, session: Session) {
  const opts = { ...cookieBase(), maxAge: SESSION_MAX_AGE };
  response.cookies.set(SESSION_COOKIE, await signSession(session), { ...opts, httpOnly: true });
  // Display-only copies for existing client code (e.g. EditJobClient reads document.cookie).
  response.cookies.set('user', encodeURIComponent(session.username), { ...opts, httpOnly: false });
  response.cookies.set('role', encodeURIComponent(session.role), { ...opts, httpOnly: false });
}

export function clearSessionCookies(response: NextResponse) {
  const opts = { ...cookieBase(), maxAge: 0, expires: new Date(0) };
  response.cookies.set(SESSION_COOKIE, '', { ...opts, httpOnly: true });
  response.cookies.set('user', '', opts);
  response.cookies.set('role', '', opts);
}

/** Session from a request's cookies (route handlers). */
export function sessionFrom(req: { cookies: { get(name: string): { value: string } | undefined } }) {
  return verifySession(req.cookies.get(SESSION_COOKIE)?.value);
}
