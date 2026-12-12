import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { requirePageRole } from '@/server/auth/require-role'
import { getProduct, listCategories } from '@/server/services/catalog'
import { listSupplies } from '@/server/services/inventory'
import { getSettings } from '@/server/services/settings'
import { PageHeader } from '@/components/ui/misc'
import { ProductEditor } from '@/components/panel/catalog/product-editor'

export const metadata = { title: 'Editar producto' }
export const dynamic = 'force-dynamic'

export default async function EditarProductoPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePageRole(['admin'])
  const { id } = await params
  const [data, categories, supplies, settings] = await Promise.all([getProduct(id), listCategories(), listSupplies(), getSettings()])
  if (!data) notFound()
  return (
    <div className="mx-auto max-w-5xl">
      <Link href="/panel/catalogo" className="mb-4 inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-canela hover:text-cacao">
        <ArrowLeft className="size-4" aria-hidden /> Catálogo
      </Link>
      <PageHeader title={data.product.name} description={data.product.category_name} />
      <ProductEditor
        key={data.product.updated_at}
        categories={categories}
        supplies={supplies.map((s) => ({ id: s.id, name: s.name, unit: s.unit, active: s.active }))}
        product={data.product}
        recipe={data.recipe}
        ivaRateBp={Number(settings.iva_rate_bp)}
      />
    </div>
  )
}
