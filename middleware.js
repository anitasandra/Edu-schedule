import { withAuth } from 'next-auth/middleware';
import { NextResponse } from 'next/server';

export default withAuth(
  function middleware(req) {
    const role = req.nextauth.token?.role;
    const path = req.nextUrl.pathname;

    if (path.startsWith('/dashboard/admin') && role !== 'admin') {
      return NextResponse.redirect(new URL('/unauthorized', req.url));
    }
    if (path.startsWith('/dashboard/lecturer') && role !== 'lecturer') {
      return NextResponse.redirect(new URL('/unauthorized', req.url));
    }
    if (path.startsWith('/dashboard/student') && role !== 'student') {
      return NextResponse.redirect(new URL('/unauthorized', req.url));
    }
    return NextResponse.next();
  },
  { callbacks: { authorized: ({ token }) => !!token } }
);

export const config = {
  matcher: ['/dashboard/:path*', '/api/timetable/:path*', '/api/sessions/:path*'],
};
