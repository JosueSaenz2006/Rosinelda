export class SeedGuardError extends Error {}

/** Solo permite el borrado automático en archivos locales fuera de producción. */
export function seedDatabaseUrl(env: Record<string, string | undefined>, args: readonly string[]): string {
  const url = env.TURSO_DATABASE_URL?.trim()
  if (!url) throw new SeedGuardError('Falta TURSO_DATABASE_URL. Define explícitamente la base de demostración.')

  // Acepta file:local.db, file:/ruta y file:///ruta, nunca file://servidor ni rutas UNC.
  const local = /^file:(?:\/{3}|\/)?[^/\\%?#\s]/i.test(url)
  const production = [env.NODE_ENV, env.VERCEL_ENV, env.VERCEL_TARGET_ENV]
    .some((value) => /^(prod|production)$/i.test(value?.trim() ?? ''))
  if ((!local || production) && !args.includes('--allow-production-reset')) {
    throw new SeedGuardError(
      'Seed bloqueado. Borrar todas las tablas en una base remota o en producción requiere --allow-production-reset.',
    )
  }
  return url
}
