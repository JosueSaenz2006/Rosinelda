// Ecuador continental usa UTC−5 todo el año (sin horario de verano).
export const ECUADOR_OFFSET_MS = -5 * 60 * 60 * 1000
const DAY = 24 * 60 * 60 * 1000

/** Rango [start, end) en ms UTC del día de Ecuador que contiene `ms`. */
export function ecuadorDayRange(ms: number = Date.now()): { start: number; end: number } {
  const local = ms + ECUADOR_OFFSET_MS
  const startLocal = Math.floor(local / DAY) * DAY
  const start = startLocal - ECUADOR_OFFSET_MS
  return { start, end: start + DAY }
}

/** Rango de los últimos `days` días de Ecuador, incluyendo hoy. */
export function ecuadorLastDays(days: number, ms: number = Date.now()): { start: number; end: number } {
  const today = ecuadorDayRange(ms)
  return { start: today.start - (days - 1) * DAY, end: today.end }
}

/** Hora local de Ecuador (0–23). */
export function ecuadorHour(ms: number): number {
  return new Date(ms + ECUADOR_OFFSET_MS).getUTCHours()
}

const fmtDateTime = new Intl.DateTimeFormat('es-EC', {
  timeZone: 'America/Guayaquil', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false,
})
const fmtDate = new Intl.DateTimeFormat('es-EC', { timeZone: 'America/Guayaquil', day: '2-digit', month: 'short' })
const fmtTime = new Intl.DateTimeFormat('es-EC', { timeZone: 'America/Guayaquil', hour: '2-digit', minute: '2-digit', hour12: false })

export function formatEcuador(ms: number): string {
  return fmtDateTime.format(new Date(ms))
}
export function formatEcuadorDate(ms: number): string {
  return fmtDate.format(new Date(ms))
}
export function formatEcuadorTime(ms: number): string {
  return fmtTime.format(new Date(ms))
}

/** 'YYYY-MM-DD' del día de Ecuador. */
export function ecuadorDateKey(ms: number): string {
  return new Date(ms + ECUADOR_OFFSET_MS).toISOString().slice(0, 10)
}

/** 'YYYY-MM-DD' (fecha de Ecuador) → ms UTC del inicio de ese día. */
export function ecuadorDateStart(key: string): number {
  return Date.parse(`${key}T00:00:00.000Z`) - ECUADOR_OFFSET_MS
}
