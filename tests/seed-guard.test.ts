import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { seedDatabaseUrl, SeedGuardError } from '../scripts/seed-guard'

const reset = '--allow-production-reset'

describe('protección del seed destructivo', () => {
  it('permite el archivo local de desarrollo', () => {
    expect(seedDatabaseUrl({ TURSO_DATABASE_URL: 'file:local.db' }, [])).toBe('file:local.db')
  })

  it('sin destino explícito nunca elige una base por defecto', () => {
    expect(() => seedDatabaseUrl({}, [reset])).toThrow(SeedGuardError)
    expect(() => seedDatabaseUrl({ TURSO_DATABASE_URL: '   ' }, [])).toThrow(SeedGuardError)
  })

  it('bloquea destinos remotos, compartidos y desconocidos sin el argumento exacto', () => {
    for (const url of ['libsql://demo.invalid', 'https://demo.invalid', 'wss://demo.invalid', 'file://server/test.db', 'otro:demo']) {
      const env = { TURSO_DATABASE_URL: url }
      expect(() => seedDatabaseUrl(env, [])).toThrow(reset)
      expect(() => seedDatabaseUrl(env, [reset + '=false'])).toThrow(reset)
      expect(seedDatabaseUrl(env, [reset])).toBe(url)
    }
  })

  it('en producción exige confirmación incluso con una base local', () => {
    for (const key of ['NODE_ENV', 'VERCEL_ENV', 'VERCEL_TARGET_ENV']) {
      const env = { TURSO_DATABASE_URL: 'file::memory:', [key]: 'production' }
      expect(() => seedDatabaseUrl(env, [])).toThrow(reset)
      expect(seedDatabaseUrl(env, [reset])).toBe('file::memory:')
    }
  })

  it('la CLI detiene el seed antes de abrir la base y no imprime la URL', () => {
    const result = spawnSync(process.execPath, ['--conditions=react-server', '--import', 'tsx', 'scripts/seed.ts'], {
      env: { ...process.env, TURSO_DATABASE_URL: 'file::memory:?invalid=privado', TURSO_AUTH_TOKEN: '', NODE_ENV: 'production' },
      encoding: 'utf8',
      windowsHide: true,
    })
    expect(result.status).toBe(1)
    expect(result.stderr).toContain(reset)
    expect(result.stdout + result.stderr).not.toMatch(/privado|file:|Reiniciando/)
  })
})

it.skipIf(!existsSync('.git'))('Git ignora secretos, bases y fotos originales, pero admite .env.example', () => {
  const paths = ['.env.local', 'local.db', 'tests/otra.db', 'assets-raw/foto.jpg']
  const ignored = execFileSync('git', ['check-ignore', '--no-index', '--', ...paths, '.env.example'], { encoding: 'utf8' })
  expect(ignored.trim().split(/\r?\n/)).toEqual(paths)
})
