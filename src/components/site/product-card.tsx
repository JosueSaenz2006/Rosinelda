import Image from 'next/image'
import { formatUSD, priceWithIva } from '@/lib/money'
import { cn } from '@/lib/utils'

const TINTS = ['bg-fresa', 'bg-mango', 'bg-hielo', 'bg-vainilla', 'bg-canela']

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
      <div className="relative aspect-[4/3] overflow-hidden bg-vainilla-100">
        {product.image_url ? (
          <Image src={product.image_url} alt={product.name} fill sizes={sizes} className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
        ) : (
          <div className={cn('grid size-full place-items-center', tint)}>
            <span className="text-6xl font-extrabold text-white/90">{product.name[0]}</span>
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
