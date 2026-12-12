import Link from 'next/link'
import Image from 'next/image'
import { Clock, IceCreamBowl, MapPin, MessageCircle, Phone } from 'lucide-react'
import { getHomeData } from '@/server/services/public-site'
import { formatUSD, priceWithIva } from '@/lib/money'
import { formatEcuadorDate } from '@/lib/dates'
import { Logo } from '@/components/ui/logo'
import { buttonClass } from '@/components/ui/button'
import { Drip } from '@/components/site/drip'
import { ProductCard } from '@/components/site/product-card'
import { SiteFooter } from '@/components/site/site-footer'

export const revalidate = 60

export default async function HomePage() {
  const { settings, featured, promos, helado, cover, ivaRateBp } = await getHomeData()
  const demo = settings.demo_notice === '1'
  const promoByProduct = new Map(promos.filter((p) => p.product_id && p.discount_percent).map((p) => [p.product_id!, p.discount_percent!]))

  return (
    <>
      <section className="relative overflow-hidden bg-vainilla-50">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-10 md:grid-cols-[1.05fr_1fr] md:pb-24 md:pt-14">
          <div>
            <Logo className="hidden md:block md:w-36" />
            <h1 className="md:mt-6 text-[44px] font-extrabold leading-[0.98] tracking-tight text-cacao sm:text-6xl lg:text-7xl">El placer de saborear</h1>
            <p className="mt-5 max-w-md text-lg leading-relaxed text-canela">
              Helados, copas, frutas con crema, granizados y café en Ibarra desde 1988.
            </p>
            <div className="mt-7 flex flex-wrap gap-3 max-sm:[&_a]:px-4 max-sm:[&_a]:text-[15px]">
              <Link href="/menu" className={buttonClass('primary', 'lg', 'rounded-full px-7')}>
                Ver el menú
              </Link>
              {promos.length > 0 && (
                <Link href="#promociones" className={buttonClass('outline', 'lg', 'rounded-full px-7')}>
                  Promociones de hoy
                </Link>
              )}
            </div>
          </div>

          {cover.length > 0 && <div className="relative mx-auto aspect-square w-full max-w-[480px]">
            <div className="absolute inset-[6%] rounded-full bg-mango" aria-hidden />
            <div className="absolute inset-[12%] overflow-hidden rounded-full ring-8 ring-white">
              <Image src={cover[0].image_url} alt={cover[0].name} fill preload sizes="(min-width: 768px) 420px, 80vw" className="object-cover" />
            </div>
            {cover[1] && <div className="absolute bottom-[4%] left-0 size-[34%] overflow-hidden rounded-full ring-[6px] ring-white">
              <Image src={cover[1].image_url} alt={cover[1].name} fill sizes="160px" className="object-cover" />
            </div>}
            {cover[2] && <div className="absolute right-0 top-[2%] size-[28%] overflow-hidden rounded-full ring-[6px] ring-white">
              <Image src={cover[2].image_url} alt={cover[2].name} fill sizes="140px" className="object-cover" />
            </div>}
            <p className="absolute bottom-[14%] right-[2%] rotate-[-6deg] rounded-full bg-fresa px-4 py-2 text-sm font-bold text-white shadow-lg">Desde 1988</p>
          </div>}
        </div>
      </section>
      <Drip className="-mt-px" />

      {helado && (
        <section aria-labelledby="helado-dia" className="mx-auto max-w-6xl px-5 pt-10">
          <div className="grid items-center gap-6 overflow-hidden rounded-[32px] bg-hielo-50 md:grid-cols-[280px_1fr]">
            <div className="relative aspect-square bg-hielo md:h-full">
              {helado.image_url ? (
                <Image src={helado.image_url} alt={helado.name} fill sizes="(min-width: 768px) 280px, 100vw" className="object-cover" />
              ) : (
                <div className="grid size-full place-items-center">
                  <IceCreamBowl className="size-24 text-cacao" strokeWidth={1.4} aria-hidden />
                </div>
              )}
            </div>
            <div className="p-6 md:py-8 md:pr-10">
              <h2 id="helado-dia" className="text-sm font-bold text-canela">
                Helado del día
              </h2>
              <p className="mt-1 text-4xl font-extrabold tracking-tight">{helado.name}</p>
              <p className="mt-2 max-w-lg text-canela">
                {helado.description ?? 'El sabor que más se ha pedido esta semana.'} Es el más pedido de los últimos 7 días.
              </p>
              <p className="mt-4 text-2xl font-extrabold tabular text-fresa">{formatUSD(priceWithIva(helado.price_cents, ivaRateBp))}</p>
            </div>
          </div>
        </section>
      )}

      {promos.length > 0 && (
        <section id="promociones" aria-labelledby="promos-title" className="mt-14 scroll-mt-20 bg-mango">
          <div className="mx-auto max-w-6xl px-5 py-14">
            <h2 id="promos-title" className="text-3xl font-extrabold tracking-tight md:text-4xl">
              Promociones
            </h2>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {promos.map((p) => (
                <li key={p.id} className="flex flex-col overflow-hidden rounded-[28px] bg-white">
                  {p.image_url && (
                    <div className="relative aspect-[16/9]">
                      <Image src={p.image_url} alt="" fill sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 92vw" className="object-cover" />
                    </div>
                  )}
                  <div className="flex flex-1 gap-4 p-5">
                    {p.discount_percent && (
                      <p className="text-4xl font-extrabold leading-none text-fresa tabular">
                        {p.discount_percent}
                        <span className="text-2xl">%</span>
                      </p>
                    )}
                    <div>
                      <h3 className="text-lg font-bold leading-tight">{p.title}</h3>
                      {p.description && <p className="mt-1 text-sm text-canela">{p.description}</p>}
                      <p className="mt-2 text-xs font-semibold text-canela">
                        {p.product_name ? `En ${p.product_name}` : 'En todo tu pedido'}
                        {p.ends_at ? `, hasta el ${formatEcuadorDate(p.ends_at - 1)}` : ''}
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {featured.length > 0 && (
        <section aria-labelledby="destacados" className="mx-auto max-w-6xl px-5 py-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="destacados" className="text-3xl font-extrabold tracking-tight md:text-4xl">
              Destacados del menú
            </h2>
            <Link href="/menu" className="inline-flex min-h-11 items-center font-semibold text-fresa underline-offset-4 hover:underline">
              Ver todo el menú
            </Link>
          </div>
          <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((p) => (
              <li key={p.id}>
                <ProductCard product={p} ivaRateBp={ivaRateBp} promoPercent={promoByProduct.get(p.id)} />
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-canela">Precios con IVA incluido. Precios de demostración.</p>
        </section>
      )}

      <section id="visitanos" aria-labelledby="visitanos-title" className="scroll-mt-20 bg-vainilla-50">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 md:grid-cols-2">
          <div>
            <h2 id="visitanos-title" className="text-3xl font-extrabold tracking-tight md:text-4xl">
              Visítanos en Ibarra
            </h2>
            <p className="mt-4 max-w-prose text-lg leading-relaxed text-canela">{settings.about}</p>
          </div>
          <div className="rounded-[28px] bg-white p-6">
            <ul className="flex flex-col gap-4">
              <Contact icon={<MapPin className="size-5" aria-hidden />} label="Dirección" value={settings.address} />
              <Contact icon={<Clock className="size-5" aria-hidden />} label="Horario" value={settings.opening_hours} />
              <Contact icon={<Phone className="size-5" aria-hidden />} label="Teléfono" value={settings.phone} />
              <Contact icon={<MessageCircle className="size-5" aria-hidden />} label="WhatsApp" value={settings.whatsapp} />
            </ul>
            {demo && (
              <p className="mt-5 rounded-2xl bg-vainilla-50 p-3 text-xs text-canela">
                Los precios, sabores, insumos, recetas, promociones, horarios y datos de contacto son de demostración.
              </p>
            )}
          </div>
        </div>
      </section>
      <SiteFooter settings={settings} />
    </>
  )
}

function Contact({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  if (!value) return null
  return (
    <li className="flex gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-fresa/10 text-fresa">{icon}</span>
      <div>
        <p className="text-sm font-semibold text-canela">{label}</p>
        <p className="font-semibold">{value}</p>
      </div>
    </li>
  )
}
