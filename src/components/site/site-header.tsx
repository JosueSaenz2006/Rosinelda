import Link from 'next/link'
import { Logo } from '@/components/ui/logo'
import { buttonClass } from '@/components/ui/button'

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-cacao/5 bg-vainilla-50/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-6 px-5 py-2.5">
        <Link href="/" aria-label="La Rosinelda, inicio" className="shrink-0">
          <Logo className="w-12" />
        </Link>
        <nav aria-label="Principal" className="ml-auto flex items-center gap-1 text-[15px] font-semibold sm:gap-3">
          <Link href="/menu" className="hidden min-h-11 items-center px-2 text-cacao hover:text-fresa sm:inline-flex">
            Menú
          </Link>
          <Link href="/#promociones" className="hidden min-h-11 items-center px-2 text-cacao hover:text-fresa sm:inline-flex">
            Promociones
          </Link>
          <Link href="/#visitanos" className="hidden min-h-11 items-center px-2 text-cacao hover:text-fresa sm:inline-flex">
            Visítanos
          </Link>
          <Link href="/menu" className={buttonClass('primary', 'md', 'rounded-full')}>
            Ver el menú
          </Link>
        </nav>
      </div>
    </header>
  )
}
