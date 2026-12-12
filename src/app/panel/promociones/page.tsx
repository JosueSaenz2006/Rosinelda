import Image from 'next/image'
import { requirePageRole } from '@/server/auth/require-role'
import { listPromotions } from '@/server/services/promotions'
import { listProductsAdmin } from '@/server/services/catalog'
import { formatEcuadorDate } from '@/lib/dates'
import { Badge, Card, EmptyState, PageHeader } from '@/components/ui/misc'
import { PromotionFormButton } from '@/components/panel/promotions/promotion-form'

export const metadata = { title: 'Promociones' }
export const dynamic = 'force-dynamic'

export default async function PromocionesPage() {
  await requirePageRole(['admin'])
  const [promos, products] = await Promise.all([listPromotions(), listProductsAdmin()])
  const productOptions = products.filter((p) => p.active).map((p) => ({ id: p.id, name: p.name }))
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Promociones"
        description="Las promociones vigentes salen en la portada del sitio. Las que tienen porcentaje se pueden aplicar desde la caja."
        actions={<PromotionFormButton products={productOptions} />}
      />
      {promos.length === 0 ? (
        <EmptyState title="No hay promociones" body="Crea una para destacarla en el sitio y aplicarla en la caja." />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {promos.map((p) => {
            const state = promotionState(p)
            return (
              <li key={p.id}>
                <Card className="flex h-full gap-4 p-4">
                  <div className="relative size-24 shrink-0 overflow-hidden rounded-xl bg-mango">
                    {p.image_url ? (
                      <Image src={p.image_url} alt="" fill sizes="96px" className="object-cover" />
                    ) : (
                      <span className="grid size-full place-items-center text-2xl font-bold text-cacao">{p.discount_percent ? `${p.discount_percent}%` : '¡!'}</span>
                    )}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-semibold">{p.title}</p>
                      <Badge tone={state === 'vigente' ? 'ok' : state === 'programada' ? 'info' : state === 'vencida' ? 'bad' : 'neutral'}>
                        {state[0].toUpperCase() + state.slice(1)}
                      </Badge>
                    </div>
                    {p.description && <p className="mt-1 line-clamp-2 text-sm text-canela">{p.description}</p>}
                    <p className="mt-2 text-sm">
                      {p.discount_percent ? `${p.discount_percent} % en ${p.product_name ?? 'todo el pedido'}` : 'Solo anuncio, sin descuento'}
                    </p>
                    <p className="text-xs text-canela">
                      {p.starts_at ? `Desde ${formatEcuadorDate(p.starts_at)}` : 'Desde ya'}
                      {p.ends_at ? ` hasta ${formatEcuadorDate(p.ends_at - 1)}` : ', sin fecha de fin'}
                    </p>
                    <div className="mt-auto flex justify-end pt-2">
                      <PromotionFormButton promo={p} products={productOptions} />
                    </div>
                  </div>
                </Card>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

function promotionState(p: { active: number; starts_at: number | null; ends_at: number | null }) {
  const now = Date.now()
  if (!p.active) return 'inactiva'
  if (p.starts_at && p.starts_at > now) return 'programada'
  if (p.ends_at && p.ends_at <= now) return 'vencida'
  return 'vigente'
}
