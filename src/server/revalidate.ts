import 'server-only'
import { revalidatePath } from 'next/cache'

/** Tras cualquier cambio de catálogo, precios, promociones o ventas. */
export function revalidateAll() {
  for (const p of ['/', '/menu', '/panel']) {
    try {
      revalidatePath(p, p === '/panel' ? 'layout' : 'page')
    } catch {
      // fuera de una petición de Next (seed, tests) no hay caché que invalidar
    }
  }
}
