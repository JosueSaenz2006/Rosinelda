import 'server-only'
import { revalidatePath } from 'next/cache'

/** Tras cualquier cambio de catálogo, precios, promociones o ventas. */
export function revalidateAll() {
  revalidatePath('/')
  revalidatePath('/menu')
  revalidatePath('/panel', 'layout')
}
