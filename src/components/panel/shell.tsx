'use client'
import Link from 'next/link'
import { Logo } from '@/components/ui/logo'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from 'motion/react'
import { openMobileDialog } from '@/components/ui/dialog'
import {
  BarChart3, Boxes, ChevronsLeft, IceCreamBowl, LogOut, Menu, Receipt, Settings, Tag, TriangleAlert, Store, X, ShoppingBasket,
} from 'lucide-react'
import { cn } from '@/lib/utils'

type Role = 'admin' | 'cajero'
type NavItem = { href: string; label: string; icon: React.ComponentType<{ className?: string }>; roles: Role[] }

const NAV: NavItem[] = [
  { href: '/panel', label: 'Panel', icon: BarChart3, roles: ['admin'] },
  { href: '/panel/pos', label: 'Caja', icon: ShoppingBasket, roles: ['admin', 'cajero'] },
  { href: '/panel/facturas', label: 'Facturas', icon: Receipt, roles: ['admin', 'cajero'] },
  { href: '/panel/catalogo', label: 'Catálogo', icon: IceCreamBowl, roles: ['admin'] },
  { href: '/panel/inventario', label: 'Inventario', icon: Boxes, roles: ['admin', 'cajero'] },
  { href: '/panel/promociones', label: 'Promociones', icon: Tag, roles: ['admin'] },
  { href: '/panel/configuracion', label: 'Configuración', icon: Settings, roles: ['admin'] },
]

const spring = { type: 'spring', stiffness: 380, damping: 34 } as const

function isActive(pathname: string, href: string) {
  return href === '/panel' ? pathname === '/panel' : pathname === href || pathname.startsWith(href + '/')
}

function NavList({ items, pathname, collapsed, layoutKey, onNavigate }: { items: NavItem[]; pathname: string; collapsed: boolean; layoutKey: string; onNavigate?: () => void }) {
  return (
    <ul className="flex flex-col gap-1">
      {items.map((item) => {
        const active = isActive(pathname, item.href)
        const Icon = item.icon
        return (
          <li key={item.href} className="group relative">
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? 'page' : undefined}
              aria-label={collapsed ? item.label : undefined}
              className={cn(
                'relative flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15px] font-medium outline-offset-0 transition-colors',
                active ? 'text-cacao' : 'text-white/80 hover:bg-white/10 hover:text-white',
              )}
            >
              {active && (
                <motion.span layoutId={`nav-pill-${layoutKey}`} transition={spring} className="absolute inset-0 rounded-xl bg-vainilla" aria-hidden />
              )}
              <Icon className="relative size-5 shrink-0" />
              <motion.span
                className="relative whitespace-nowrap"
                animate={{ opacity: collapsed ? 0 : 1, x: collapsed ? -6 : 0 }}
                transition={{ duration: 0.15 }}
                aria-hidden={collapsed}
              >
                {item.label}
              </motion.span>
            </Link>
            {collapsed && (
              <span
                role="tooltip"
                className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 translate-x-[-4px] whitespace-nowrap rounded-lg bg-cacao-900 px-2.5 py-1 text-sm font-medium text-white opacity-0 shadow-lg transition-all group-focus-within:translate-x-0 group-focus-within:opacity-100 group-hover:translate-x-0 group-hover:opacity-100"
              >
                {item.label}
              </span>
            )}
          </li>
        )
      })}
    </ul>
  )
}

function Footer({ actor, collapsed }: { actor: { name: string; role: Role }; collapsed: boolean }) {
  return (
    <div className="mt-auto flex flex-col gap-2 border-t border-white/10 pt-4">
      <div className={cn('flex items-center gap-3 px-2', collapsed && 'justify-center px-0')}>
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-mango text-sm font-bold text-cacao" aria-hidden>
          {actor.name.slice(0, 1).toUpperCase()}
        </span>
        {!collapsed && (
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">{actor.name}</p>
            <p className="text-xs text-white/70">{actor.role === 'admin' ? 'Administración' : 'Caja'}</p>
          </div>
        )}
      </div>
      <form action="/api/auth/logout" method="post">
        <button
          className={cn('flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-[15px] text-white/80 hover:bg-white/10 hover:text-white', collapsed && 'justify-center px-0')}
          aria-label="Cerrar sesión"
        >
          <LogOut className="size-5 shrink-0" />
          {!collapsed && 'Cerrar sesión'}
        </button>
      </form>
    </div>
  )
}

export function PanelShell({ actor, lowStockCount, children }: { actor: { name: string; role: Role }; lowStockCount: number; children: React.ReactNode }) {
  const pathname = usePathname()
  const items = NAV.filter((n) => n.roles.includes(actor.role))
  const [collapsed, setCollapsed] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const reduce = useReducedMotion()
  const isPos = pathname.startsWith('/panel/pos')

  useEffect(() => {
    // La caja arranca con el menú colapsado para dar espacio a la grilla de productos.
    const saved = localStorage.getItem('rs-nav-collapsed')
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCollapsed(saved ? saved === '1' : isPos)
  }, [isPos])
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDrawer(false)
  }, [pathname])

  function toggle() {
    setCollapsed((c) => {
      localStorage.setItem('rs-nav-collapsed', c ? '0' : '1')
      return !c
    })
  }

  // La vista de impresión de la factura no lleva menú ni avisos.
  if (pathname.endsWith('/imprimir')) return <>{children}</>

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-dvh bg-[#fbf9f5]">
        {/* Barra lateral de escritorio: el elemento de interacción del Vibe Pack */}
        <motion.aside
          animate={{ width: collapsed ? 80 : 252 }}
          transition={reduce ? { duration: 0 } : spring}
          className="no-print sticky top-0 hidden h-dvh shrink-0 flex-col bg-cacao px-3 py-5 lg:flex"
          aria-label="Menú del panel"
        >
          <div className={cn('mb-6 flex items-center gap-2 px-1', collapsed ? 'justify-center' : 'justify-between')}>
            <Link href="/" className="flex items-center gap-2 rounded-xl bg-white p-1.5" aria-label="Ver el sitio público">
              <Logo className="w-9" />
            </Link>
            {!collapsed && <span className="mr-auto text-sm font-semibold text-white/80">Panel</span>}
          </div>
          <nav>
            <NavList items={items} pathname={pathname} collapsed={collapsed} layoutKey="desk" />
          </nav>
          <button
            onClick={toggle}
            className="mt-4 flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm text-white/70 hover:bg-white/10 hover:text-white"
            aria-label={collapsed ? 'Expandir menú' : 'Colapsar menú'}
            aria-expanded={!collapsed}
          >
            <motion.span animate={{ rotate: collapsed ? 180 : 0 }} transition={spring} className="grid">
              <ChevronsLeft className="size-5" />
            </motion.span>
            {!collapsed && 'Colapsar'}
          </button>
          <Footer actor={actor} collapsed={collapsed} />
        </motion.aside>

        <div className="flex min-w-0 flex-1 flex-col">
          {/* Barra superior móvil */}
          <header className="no-print sticky top-0 z-30 flex h-[61px] items-center gap-3 border-b border-cacao/10 bg-white/95 px-4 py-2 backdrop-blur lg:hidden">
            <button onClick={() => setDrawer(true)} aria-haspopup="dialog" aria-expanded={drawer} className="grid size-11 place-items-center rounded-xl hover:bg-vainilla-50" aria-label="Abrir menú">
              <Menu className="size-6" />
            </button>
            <Logo className="w-9" />
            <span className="ml-auto rounded-full bg-vainilla-50 px-2.5 py-1 text-xs font-semibold">{actor.role === 'admin' ? 'Admin' : 'Caja'}</span>
          </header>

          {lowStockCount > 0 && (
            <div className="no-print flex items-center gap-2 bg-mango lg:sticky lg:top-0 lg:z-30 lg:h-9 px-4 py-2 text-sm text-cacao lg:px-8" role="status">
              <TriangleAlert className="size-4 shrink-0" aria-hidden />
              <span>
                {lowStockCount === 1 ? 'Un insumo está' : `${lowStockCount} insumos están`} en el mínimo o por debajo.
              </span>
              <Link href="/panel/inventario?bajo=1" className="ml-auto font-semibold underline underline-offset-2">
                Ver inventario
              </Link>
            </div>
          )}

          <main className={cn('flex-1', isPos ? (lowStockCount ? 'p-0 lg:[--pos-offset:36px]' : 'p-0') : 'px-4 py-6 lg:px-8 lg:py-8')}>{children}</main>
        </div>

        {/* Menú móvil */}
        <AnimatePresence>
          {drawer && (
              <motion.dialog
                ref={openMobileDialog}
                onClose={(e) => { if (!e.currentTarget.open) setDrawer(false) }}
                onClick={(e) => { if (e.clientX > e.currentTarget.getBoundingClientRect().right) setDrawer(false) }}
                className="fixed inset-y-0 left-0 m-0 flex h-dvh max-h-dvh w-72 flex-col overflow-y-auto bg-cacao px-3 py-5 text-white backdrop:bg-cacao/40 lg:hidden"
                initial={{ x: -300 }}
                animate={{ x: 0 }}
                exit={{ x: -300 }}
                transition={reduce ? { duration: 0 } : spring}
                aria-label="Menú del panel"
              >
                <div className="mb-6 flex items-center justify-between px-1">
                  <span className="rounded-xl bg-white p-1.5">
                    <Logo className="w-9" />
                  </span>
                  <button onClick={() => setDrawer(false)} className="grid size-11 place-items-center rounded-xl text-white hover:bg-white/10" aria-label="Cerrar menú">
                    <X className="size-6" />
                  </button>
                </div>
                <nav>
                  <NavList items={items} pathname={pathname} collapsed={false} layoutKey="mobile" />
                </nav>
                <Link href="/" className="mt-4 flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15px] text-white/80 hover:bg-white/10">
                  <Store className="size-5" /> Ver el sitio
                </Link>
                <Footer actor={actor} collapsed={false} />
              </motion.dialog>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  )
}
