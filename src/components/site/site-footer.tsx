import Link from 'next/link'
import { Logo } from '@/components/ui/logo'

export function SiteFooter({ settings }: { settings: { instagram: string; facebook: string; business_name: string } }) {
  return (
    <footer className="bg-vainilla-100">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 sm:flex-row sm:items-center">
        <Logo className="w-20" />
        <div className="text-sm text-canela">
          <p className="font-semibold text-cacao">{settings.business_name}</p>
          <p>Heladería, frutería y cafetería en Ibarra desde 1988.</p>
          <p className="mt-1">Sitio de demostración para VIBETHON 2026.</p>
        </div>
        <nav aria-label="Pie de página" className="flex flex-wrap gap-x-5 gap-y-1 text-sm font-semibold sm:ml-auto">
          <Link href="/menu" className="inline-flex min-h-11 items-center hover:text-fresa">
            Menú
          </Link>
          {settings.instagram && (
            <a href={settings.instagram} className="inline-flex min-h-11 items-center hover:text-fresa" rel="noopener noreferrer" target="_blank">
              Instagram
            </a>
          )}
          {settings.facebook && (
            <a href={settings.facebook} className="inline-flex min-h-11 items-center hover:text-fresa" rel="noopener noreferrer" target="_blank">
              Facebook
            </a>
          )}
          <Link href="/login" className="inline-flex min-h-11 items-center text-canela hover:text-cacao">
            Personal
          </Link>
        </nav>
      </div>
    </footer>
  )
}
