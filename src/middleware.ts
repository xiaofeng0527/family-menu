import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// 管理员路由保护
const adminPaths = ['/admin'];
const adminIgnorePaths = ['/admin/login', '/api/admin'];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 检查是否是管理员路径
  const isAdminPath = adminPaths.some((path) => pathname.startsWith(path));
  const isAdminIgnorePath = adminIgnorePaths.some((path) => pathname.startsWith(path));

  if (isAdminPath && !isAdminIgnorePath) {
    // 检查 admin_session cookie
    const adminSession = request.cookies.get('admin_session');

    if (!adminSession) {
      const loginUrl = new URL('/admin/login', request.url);
      loginUrl.searchParams.set('redirect', pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*'],
};
