import { requirePageRole } from '@/server/auth/require-role'
import { getSettings } from '@/server/services/settings'
import { PageHeader } from '@/components/ui/misc'
import { SettingsForm } from '@/components/panel/settings-form'

export const metadata = { title: 'Configuración' }
export const dynamic = 'force-dynamic'

export default async function ConfiguracionPage() {
  await requirePageRole(['admin'])
  const settings = await getSettings()
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Configuración" description="Datos del negocio, IVA y textos del sitio público. Dirección, teléfonos y horario vienen como datos de demostración." />
      <SettingsForm initial={settings} />
    </div>
  )
}
