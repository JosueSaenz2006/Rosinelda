import 'server-only'
import { eq } from 'drizzle-orm'
import { redirect } from 'next/navigation'
import { getDb, schema } from '@/server/db/client'
import { ApiError } from '@/server/errors'
import { readSession } from './session'
import type { Role } from './token'

export type Actor = { id: string; name: string; email: string; role: Role }

/** Relee el usuario en la BD: un usuario desactivado o con rol cambiado pierde acceso al instante. */
async function currentActor(): Promise<Actor | null> {
  const session = await readSession()
  if (!session) return null
  const [user] = await getDb()
    .select({ id: schema.users.id, name: schema.users.name, email: schema.users.email, role: schema.users.role, active: schema.users.active })
    .from(schema.users)
    .where(eq(schema.users.id, session.sub))
    .limit(1)
  if (!user || user.active !== 1) return null
  return { id: user.id, name: user.name, email: user.email, role: user.role }
}

/** Para Route Handlers: 401 sin sesión, 403 sin permiso. */
export async function requireRole(roles: Role[]): Promise<Actor> {
  const actor = await currentActor()
  if (!actor) throw new ApiError('NO_AUTENTICADO', 'Inicia sesión para continuar')
  if (!roles.includes(actor.role)) throw new ApiError('PROHIBIDO', 'Tu rol no tiene permiso para esta acción')
  return actor
}

/** Para páginas del panel: redirige al login o a la caja si el rol no alcanza. */
export async function requirePageRole(roles: Role[]): Promise<Actor> {
  const actor = await currentActor()
  if (!actor) redirect('/login')
  if (!roles.includes(actor.role)) redirect('/panel/sin-permiso')
  return actor
}

export async function optionalActor(): Promise<Actor | null> {
  return currentActor()
}
