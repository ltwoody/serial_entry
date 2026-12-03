import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { SESSION_COOKIE, verifySession } from '@/lib/session';

// Pages anyone can open.
const PUBLIC_PAGES = ['/login', '/unauthorized'];
// API routes that work without a session.
const PUBLIC_APIS = ['/api/login', '/api/logout', '/api/auth/cpw/callback'];
// Admin-only areas (matches what the Navbar / job report show only to admins).
const ADMIN_PAGES = ['/signup', '/import-jobs', '/product-master'];
const ADMIN_APIS = ['/api/signup', '/api/import-jobs', '/api/template-import-jobs', '/api/upload-product', '/api/delete-job', '/api/export-jobs'];

const matches = (pathname: string, prefixes: string[]) =>
  prefixes.some(p => pathname === p || pathname.startsWith(`${p}/`));

/**
 * Authentication and authorization for every page and API route.
 * Identity comes only from the signed `auth` cookie (see lib/session.ts); the readable
 * `user` / `role` cookies are display copies and are never trusted here.
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isApi = pathname.startsWith('/api/');

  if (isApi && matches(pathname, PUBLIC_APIS)) return NextResponse.next();

  const session = await verifySession(request.cookies.get(SESSION_COOKIE)?.value);

  if (!session) {
    if (isApi) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    if (PUBLIC_PAGES.includes(pathname)) return NextResponse.next();
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // Already signed in: no need to see the login page.
  if (pathname === '/login') return NextResponse.redirect(new URL('/', request.url));

  if (session.role !== 'admin') {
    if (isApi && matches(pathname, ADMIN_APIS)) return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
    if (!isApi && matches(pathname, ADMIN_PAGES)) return NextResponse.redirect(new URL('/unauthorized', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    // Everything except Next.js internals, the favicon and public assets (e.g. /shokzserial_icon.svg).
    // API paths are always matched, even if they contain a dot.
    '/((?!_next/static|_next/image|favicon.ico|(?!api/).*\\.(?:svg|png|jpe?g|gif|webp|ico|txt)$).*)',
  ],
};
