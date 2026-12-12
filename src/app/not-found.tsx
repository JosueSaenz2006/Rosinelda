import Link from 'next/link'
import { Logo } from '@/components/ui/logo'
import { buttonClass } from '@/components/ui/button'

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-vainilla-50 px-6 text-center">
      <div>
        <Logo className="mx-auto w-24" />
        <h1 className="mt-6 text-3xl font-extrabold">Esta página se derritió</h1>
        <p className="mt-2 text-canela">No encontramos lo que buscabas.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/" className={buttonClass('primary', 'md', 'rounded-full')}>
            Ir al inicio
          </Link>
          <Link href="/menu" className={buttonClass('outline', 'md', 'rounded-full')}>
            Ver el menú
          </Link>
        </div>
      </div>
    </main>
  )
}
