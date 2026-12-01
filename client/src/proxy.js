// Hides the admin panel behind a secret path on the SAME domain.
//   https://yourdomain.com/<ADMIN_PATH>/...  -> served from src/app/admin/...
//   https://yourdomain.com/admin/...         -> 404
import { NextResponse } from 'next/server';

const ADMIN_PATH = process.env.ADMIN_PATH; // server-only, never NEXT_PUBLIC_

export function proxy(request) {
  const { pathname } = request.nextUrl;

  // 1. Block direct access to the real folder name
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return NextResponse.rewrite(new URL('/404', request.url));
  }

  // 2. Secret path -> internal /admin (URL in the browser stays the secret one)
  if (ADMIN_PATH && (pathname === `/${ADMIN_PATH}` || pathname.startsWith(`/${ADMIN_PATH}/`))) {
    const url = request.nextUrl.clone();
    url.pathname = '/admin' + pathname.slice(ADMIN_PATH.length + 1);
    // TODO (with backend): no valid admin session cookie and not on /login -> rewrite to admin login
    return NextResponse.rewrite(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)'],
};
