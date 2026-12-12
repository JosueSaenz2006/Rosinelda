import { getMenuData } from '@/server/services/public-site'
import { ProductCard } from '@/components/site/product-card'
import { SiteFooter } from '@/components/site/site-footer'

export const revalidate = 60
export const metadata = { title: 'Menú', description: 'Helados, copas, frutas con crema, granizados, cafetería y comida de La Rosinelda. Precios con IVA.' }

export default async function MenuPage() {
  const { settings, menu, promos, ivaRateBp } = await getMenuData()
  const promoByProduct = new Map(promos.filter((p) => p.product_id && p.discount_percent).map((p) => [p.product_id!, p.discount_percent!]))
  return (
    <>
      <section className="bg-vainilla-50">
        <div className="mx-auto max-w-6xl px-5 pb-8 pt-12">
          <h1 className="text-5xl font-extrabold tracking-tight md:text-6xl">Menú</h1>
          <p className="mt-3 max-w-xl text-lg text-canela">Todo lo que preparamos hoy. Precios con IVA incluido; son precios de demostración.</p>
        </div>
      </section>
      <nav aria-label="Categorías del menú" className="sticky top-[69px] z-20 border-b border-cacao/5 bg-white/95 backdrop-blur">
        <ul className="mx-auto flex max-w-6xl gap-2 overflow-x-auto px-5 py-3">
          {menu.map((c) => (
            <li key={c.id}>
              <a href={`#${c.slug}`} className="inline-flex min-h-10 shrink-0 items-center whitespace-nowrap rounded-full bg-vainilla-50 px-4 text-sm font-semibold hover:bg-vainilla-100">
                {c.name}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="mx-auto max-w-6xl px-5 pb-16">
        {menu.length === 0 && <p className="py-16 text-center text-canela">El menú se está actualizando. Vuelve en un momento.</p>}
        {menu.map((c) => (
          <section key={c.id} id={c.slug} aria-labelledby={`h-${c.slug}`} className="scroll-mt-36 pt-12">
            <h2 id={`h-${c.slug}`} className="text-3xl font-extrabold tracking-tight">
              {c.name}
            </h2>
            <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {c.products.map((p) => (
                <li key={p.id}>
                  <ProductCard product={p} ivaRateBp={ivaRateBp} promoPercent={promoByProduct.get(p.id)} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <SiteFooter settings={settings} />
    </>
  )
}
