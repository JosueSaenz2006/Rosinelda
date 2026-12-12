import Link from 'next/link'
import { ShieldAlert } from 'lucide-react'
import { buttonClass } from '@/components/ui/button'

export const metadata = { title: 'Sin permiso' }

export default function SinPermiso() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 py-20 text-center">
      <ShieldAlert className="size-12 text-fresa" aria-hidden />
      <h1 className="text-2xl font-bold">Esta sección es solo para administración</h1>
      <p className="text-canela">Tu cuenta de caja puede vender, ver facturas y consultar el inventario.</p>
      <Link href="/panel/pos" className={buttonClass('primary', 'lg', 'mt-2')}>
        Volver a la caja
      </Link>
    </div>
  )
}
