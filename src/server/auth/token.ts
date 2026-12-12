import { SignJWT, jwtVerify } from 'jose'

// Sin 'server-only': lo usa también src/proxy.ts. No toca la BD.

export const SESSION_COOKIE = 'rs_session'
export const SESSION_HOURS = 12
export type Role = 'admin' | 'cajero'
export type SessionPayload = { sub: string; role: Role; name: string }

function secret() {
  const s = process.env.SESSION_SECRET
  if (!s || s.length < 32) throw new Error('SESSION_SECRET debe tener al menos 32 caracteres (ver .env.example)')
  return new TextEncoder().encode(s)
}

export async function signSession(p: SessionPayload): Promise<string> {
  return new SignJWT({ role: p.role, name: p.name })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(p.sub)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_HOURS}h`)
    .sign(secret())
}

export async function verifySession(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ['HS256'] })
    if (typeof payload.sub !== 'string' || (payload.role !== 'admin' && payload.role !== 'cajero')) return null
    return { sub: payload.sub, role: payload.role, name: String(payload.name ?? '') }
  } catch {
    return null
  }
}
