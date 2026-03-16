import { NextRequest, NextResponse } from 'next/server'
import { getSessionCookie } from 'better-auth/cookies'

// Role → destination mapping (locked in CONTEXT.md)
const ROLE_DEST: Record<string, string> = {
  customer: '/',
  chef: '/kitchen',
  delivery: '/delivery',
  admin: '/admin',
}

// Public routes: no session required
const PUBLIC_ROUTES = ['/', '/login']

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Fast optimistic check — reads cookie, no DB call
  const sessionCookie = getSessionCookie(request)

  // Public route without session: allow
  if (!sessionCookie && PUBLIC_ROUTES.includes(pathname)) {
    return NextResponse.next()
  }

  // Protected route without session: redirect to login
  if (!sessionCookie) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  // Already authenticated, hitting /login: redirect to role-based destination
  // auth.api.getSession() is called ONLY here (post-login redirect) to avoid
  // a DB call on every single request (see RESEARCH.md Pitfall 3 and Anti-Patterns)
  if (pathname === '/login' && sessionCookie) {
    try {
      const { auth } = await import('@backend/plugins/auth/better-auth')
      const session = await auth.api.getSession({ headers: request.headers })
      const role = (session?.user as { role?: string })?.role ?? 'customer'
      const dest = ROLE_DEST[role] ?? '/'
      return NextResponse.redirect(new URL(dest, request.url))
    } catch {
      // If backend auth import fails (e.g. DB not running), fall through to next()
      // rather than breaking the entire routing — log for debugging
      console.error('[proxy] auth.api.getSession failed — falling through')
      return NextResponse.next()
    }
  }

  // Authenticated on non-login route: allow
  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.png$).*)'],
}
