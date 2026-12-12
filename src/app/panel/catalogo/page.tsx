import Link from 'next/link'
import Image from 'next/image'
import { Plus } from 'lucide-react'
import { requirePageRole } from '@/server/auth/require-role'
import { listCategories, listProductsAdmin } from '@/server/services/catalog'
import { formatUSD } from '@/lib/money'
import { cn } from '@/lib/utils'
import { Badge, EmptyState, PageHeader } from '@/components/ui/misc'
import { buttonClass } from '@/components/ui/button'
import { Input } from '@/components/ui/field'
import { NewCategory } from '@/components/panel/catalog/new-category'

export const metadata = { title: 'Catálogo' }
export const dynamic = 'force-dynamic'

export default async function CatalogoPage({ searchParams }: { searchParams: Promise<{ q?: string; categoria?: string }> }) {
  await requirePageRole(['admin'])
  const sp = await searchParams
  const [categories, products] = await Promise.all([listCategories(), listProductsAdmin({ q: sp.q?.trim() || undefined, categoryId: sp.categoria })])
  const link = (cat?: string) => {
    const u = new URLSearchParams()
    if (sp.q) u.set('q', sp.q)
    if (cat) u.set('categoria', cat)
    const s = u.toString()
    return `/panel/catalogo${s ? `?${s}` : ''}`
  }
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Catálogo"
        description="Productos, precios sin IVA, fotos y recetas. Un producto solo se vende si está activo y tiene receta."
        actions={
          <>
            <NewCategory nextOrder={(categories.at(-1)?.sort_order ?? 0) + 10} />
            <Link href="/panel/catalogo/nuevo" className={buttonClass('primary')}>
              <Plus className="size-4" aria-hidden /> Nuevo producto
            </Link>
          </>
        }
      />
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
        <nav aria-label="Categorías" className="flex gap-2 overflow-x-auto pb-1">
          <Link href={link()} aria-current={!sp.categoria ? 'page' : undefined} className={chip(!sp.categoria)}>
            Todas
          </Link>
          {categories.map((c) => (
            <Link key={c.id} href={link(c.id)} aria-current={sp.categoria === c.id ? 'page' : undefined} className={chip(sp.categoria === c.id)}>
              {c.name}
            </Link>
          ))}
        </nav>
        <form className="lg:ml-auto lg:w-72" role="search">
          {sp.categoria && <input type="hidden" name="categoria" value={sp.categoria} />}
          <label className="sr-only" htmlFor="q">
            Buscar producto
          </label>
          <Input id="q" name="q" defaultValue={sp.q} placeholder="Buscar producto" />
        </form>
      </div>

      {products.length === 0 ? (
        <EmptyState
          title="No hay productos aquí"
          body="Crea el primero o cambia el filtro."
          action={
            <Link href="/panel/catalogo/nuevo" className={buttonClass('primary')}>
              Nuevo producto
            </Link>
          }
        />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {products.map((p) => (
            <li key={p.id}>
              <Link
                href={`/panel/catalogo/${p.id}`}
                className={cn('flex gap-3 rounded-2xl border border-cacao/10 bg-white p-3 transition-colors hover:border-cacao/30', !p.active && 'bg-vainilla-50/50')}
              >
                <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-vainilla-100">
                  {p.image_url ? (
                    <Image src={p.image_url} alt="" fill sizes="80px" className={cn('object-cover', !p.active && 'grayscale')} />
                  ) : (
                    <span className="grid size-full place-items-center text-xs text-canela">Sin foto</span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{p.name}</p>
                  <p className="text-sm text-canela">{p.category_name}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 font-semibold tabular">{formatUSD(p.price_cents)}</span>
                    {p.active ? <Badge tone="ok">Activo</Badge> : <Badge>Inactivo</Badge>}
                    {p.recipe_count === 0 && <Badge tone="bad">Sin receta</Badge>}
                    {p.featured === 1 && <Badge tone="promo">Destacado</Badge>}
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function chip(active: boolean) {
  return cn(
    'inline-flex min-h-10 shrink-0 items-center rounded-full border px-4 text-sm font-semibold transition-colors',
    active ? 'border-cacao bg-cacao text-white' : 'border-cacao/15 bg-white text-canela hover:text-cacao',
  )
}
