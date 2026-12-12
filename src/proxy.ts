import { NextResponse, type NextRequest } from 'next/server'
import { SESSION_COOKIE, verifySession } from '@/server/auth/token'

// Solo redirige. La autorización real se hace en cada página y Route Handler con requireRole.
export async function proxy(request: NextRequest) {
  const session = await verifySession(request.cookies.get(SESSION_COOKIE)?.value)
  const { pathname } = request.nextUrl
  if (pathname.startsWith('/panel') && !session) {
    const url = new URL('/login', request.url)
    url.searchParams.set('next', pathname)
    return NextResponse.redirect(url)
  }
  if (pathname === '/login' && session) {
    return NextResponse.redirect(new URL(session.role === 'cajero' ? '/panel/pos' : '/panel', request.url))
  }
  return NextResponse.next()
}

export const config = { matcher: ['/panel/:path*', '/login'] }
