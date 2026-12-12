import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { Logo } from '@/components/ui/logo'
import { LoginForm } from './login-form'

export const metadata: Metadata = { title: 'Ingreso del personal' }

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams
  const safeNext = next?.startsWith('/panel') ? next : undefined
  return (
    <main className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <div className="relative hidden overflow-hidden bg-cacao lg:block">
        <Image src="/products/copa-rosinelda.webp" alt="" fill priority sizes="55vw" className="object-cover opacity-90" />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-cacao via-cacao/70 to-transparent p-10 pt-32 text-white">
          <p className="max-w-md text-3xl font-bold leading-tight">El placer de saborear, ahora también en caja.</p>
          <p className="mt-3 max-w-md text-white/85">Ventas, facturas, inventario y el sitio del local en un solo lugar.</p>
        </div>
      </div>
      <div className="flex flex-col justify-center px-6 py-12 sm:px-12">
        <div className="mx-auto w-full max-w-sm">
          <Link href="/" aria-label="Volver al sitio de La Rosinelda">
            <Logo className="w-24" priority />
          </Link>
          <h1 className="mt-8 text-2xl font-bold">Ingreso del personal</h1>
          <p className="mt-1 text-canela">Usa tu correo del local.</p>
          <LoginForm next={safeNext} />
          <div className="mt-8 rounded-2xl bg-hielo-50 p-4 text-sm">
            <p className="font-semibold">Cuentas de demostración</p>
            <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
              <dt className="text-canela">Admin</dt>
              <dd>admin@rosinelda.demo / Admin2026!</dd>
              <dt className="text-canela">Caja</dt>
              <dd>cajero@rosinelda.demo / Cajero2026!</dd>
            </dl>
          </div>
        </div>
      </div>
    </main>
  )
}
