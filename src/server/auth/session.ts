import 'server-only'
import { cookies } from 'next/headers'
import { SESSION_COOKIE, SESSION_HOURS, signSession, verifySession, type SessionPayload } from './token'

export async function createSessionCookie(p: SessionPayload) {
  const token = await signSession(p)
  const jar = await cookies()
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_HOURS * 60 * 60,
  })
}

export async function clearSessionCookie() {
  const jar = await cookies()
  jar.delete(SESSION_COOKIE)
}

export async function readSession(): Promise<SessionPayload | null> {
  const jar = await cookies()
  return verifySession(jar.get(SESSION_COOKIE)?.value)
}
