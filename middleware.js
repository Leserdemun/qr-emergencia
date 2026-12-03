import { NextResponse } from 'next/server';
import { COOKIE_SESION, leerSesion } from './lib/sesion';

export async function middleware(req) {
  if (req.nextUrl.pathname.startsWith('/admin/login')) return NextResponse.next();

  const sesion = await leerSesion(req.cookies.get(COOKIE_SESION)?.value);
  if (!sesion) {
    return NextResponse.redirect(new URL('/admin/login', req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*']
};
