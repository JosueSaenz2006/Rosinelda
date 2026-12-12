import { NextResponse } from 'next/server'
import { getDb, schema } from '@/server/db/client'
import { eq } from 'drizzle-orm'
import { ApiError, handler, readJson } from '@/server/errors'
import { loginSchema } from '@/lib/validation'
import { verifyPassword } from '@/server/auth/password'
import { createSessionCookie } from '@/server/auth/session'

export const POST = handler(async (req: Request) => {
  const { email, password } = loginSchema.parse(await readJson(req))
  const [user] = await getDb().select().from(schema.users).where(eq(schema.users.email, email)).limit(1)
  // Mismo mensaje para correo inexistente y contraseña errada: no revela qué cuentas existen.
  if (!user || user.active !== 1 || !(await verifyPassword(password, user.passwordHash))) {
    throw new ApiError('NO_AUTENTICADO', 'Correo o contraseña incorrectos')
  }
  await createSessionCookie({ sub: user.id, role: user.role, name: user.name })
  return NextResponse.json({ role: user.role, name: user.name, redirectTo: user.role === 'cajero' ? '/panel/pos' : '/panel' })
})
