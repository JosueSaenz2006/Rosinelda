import Image from 'next/image'
import { IceCreamBowl } from 'lucide-react'
import { formatUSD, priceWithIva } from '@/lib/money'
import { cn } from '@/lib/utils'

const TINTS = ['bg-fresa text-white', 'bg-mango text-cacao', 'bg-hielo text-cacao', 'bg-vainilla text-cacao', 'bg-canela text-white']

export function ProductCard({
  product, ivaRateBp, promoPercent, className, sizes = '(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 92vw',
}: {
  product: { name: string; description: string | null; price_cents: number; image_url: string | null }
  ivaRateBp: number
  promoPercent?: number | null
  className?: string
  sizes?: string
}) {
  const tint = TINTS[product.name.length % TINTS.length]
  return (
    <article className={cn('group flex h-full flex-col overflow-hidden rounded-[28px] bg-white shadow-[0_1px_0_#61340E14]', className)}>
      <div className={cn('relative overflow-hidden bg-vainilla-100', product.image_url ? 'aspect-[4/3]' : 'h-32')}>
        {product.image_url ? (
          <Image src={product.image_url} alt={product.name} fill sizes={sizes} className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
        ) : (
          <div className={cn('grid size-full place-items-center', tint)}>
            <IceCreamBowl className="size-20" strokeWidth={1.35} aria-hidden />
          </div>
        )}
        {promoPercent ? <span className="absolute left-3 top-3 rounded-full bg-mango px-3 py-1 text-sm font-bold text-cacao">−{promoPercent} %</span> : null}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-5">
        <h3 className="text-lg font-bold leading-tight text-cacao">{product.name}</h3>
        {product.description && <p className="text-sm leading-relaxed text-canela">{product.description}</p>}
        <p className="mt-auto pt-3 text-xl font-extrabold tabular text-fresa">{formatUSD(priceWithIva(product.price_cents, ivaRateBp))}</p>
      </div>
    </article>
  )
}
