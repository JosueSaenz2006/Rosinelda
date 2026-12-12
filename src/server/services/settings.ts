import 'server-only'
import { all, getClientBatch } from './_shared'
import { SETTINGS_KEYS, type SettingKey } from '@/lib/validation'

export type Settings = Record<SettingKey, string>

// Valores por defecto. Todo lo de contacto y horario es DEMO declarado (no viene de la carpeta del cliente).
export const DEFAULT_SETTINGS: Settings = {
  iva_rate_bp: '1500',
  business_name: 'La Rosinelda',
  tagline: 'Heladería · Frutería · Cafetería · Ibarra, desde 1988',
  about:
    'Desde 1988 en Ibarra, La Rosinelda prepara helados, copas, frutas con crema, granizados y cafetería para compartir en familia.',
  address: 'Dirección de demostración, Ibarra, Ecuador',
  phone: '06 000 0000 (demo)',
  whatsapp: '+593 99 000 0000 (demo)',
  instagram: 'https://instagram.com/',
  facebook: 'https://facebook.com/',
  opening_hours: 'Lunes a domingo, 10:00 a 21:00 (horario de demostración)',
  demo_notice: '1',
}

export async function getSettings(): Promise<Settings> {
  const rows = await all<{ key: string; value: string }>('SELECT key, value FROM settings')
  const out = { ...DEFAULT_SETTINGS }
  for (const r of rows) if ((SETTINGS_KEYS as readonly string[]).includes(r.key)) out[r.key as SettingKey] = r.value
  return out
}

export async function getIvaRateBp(): Promise<number> {
  const s = await getSettings()
  const n = Number(s.iva_rate_bp)
  return Number.isInteger(n) && n >= 0 ? n : 1500
}

export async function updateSettings(patch: Partial<Settings>, now: number) {
  const entries = Object.entries(patch).filter(([, v]) => v !== undefined) as [SettingKey, string][]
  if (entries.length === 0) return
  await getClientBatch(
    entries.map(([key, value]) => ({
      sql: 'INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at',
      args: [key, value, now],
    })),
  )
}
