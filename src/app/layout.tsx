import type { Metadata, Viewport } from 'next'
import { Toaster } from 'sonner'
import './globals.css'

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000')

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: 'La Rosinelda · Heladería, frutería y cafetería en Ibarra', template: '%s · La Rosinelda' },
  description: 'Helados, copas, frutas con crema, granizados y cafetería en Ibarra desde 1988. Sitio de demostración para VIBETHON 2026.',
  icons: { icon: '/brand/rosinelda-logo.svg' },
  openGraph: { title: 'La Rosinelda', description: 'El placer de saborear. Ibarra, desde 1988.', images: ['/products/copa-rosinelda.webp'], locale: 'es_EC', type: 'website' },
}

export const viewport: Viewport = { themeColor: '#61340E' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-dvh font-sans">
        {children}
        <Toaster position="top-center" richColors closeButton />
      </body>
    </html>
  )
}
