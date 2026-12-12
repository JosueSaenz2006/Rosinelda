import { requirePageRole } from '@/server/auth/require-role'
import { lowStockSupplies } from '@/server/services/inventory'
import { PanelShell } from '@/components/panel/shell'

export const dynamic = 'force-dynamic'

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const actor = await requirePageRole(['admin', 'cajero'])
  const low = await lowStockSupplies()
  return (
    <PanelShell actor={{ name: actor.name, role: actor.role }} lowStockCount={low.length}>
      {children}
    </PanelShell>
  )
}
