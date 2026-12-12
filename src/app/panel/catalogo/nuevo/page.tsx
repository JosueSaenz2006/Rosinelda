import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { requirePageRole } from '@/server/auth/require-role'
import { listCategories } from '@/server/services/catalog'
import { getSettings } from '@/server/services/settings'
import { PageHeader } from '@/components/ui/misc'
import { ProductEditor } from '@/components/panel/catalog/product-editor'

export const metadata = { title: 'Nuevo producto' }

export default async function NuevoProductoPage() {
  await requirePageRole(['admin'])
  const [categories, settings] = await Promise.all([listCategories(), getSettings()])
  return (
    <div className="mx-auto max-w-5xl">
      <Link href="/panel/catalogo" className="mb-4 inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-canela hover:text-cacao">
        <ArrowLeft className="size-4" aria-hidden /> Catálogo
      </Link>
      <PageHeader title="Nuevo producto" description="Se crea inactivo. Después de guardarlo, agrega la receta y actívalo." />
      <ProductEditor categories={categories} supplies={[]} ivaRateBp={Number(settings.iva_rate_bp)} />
    </div>
  )
}
