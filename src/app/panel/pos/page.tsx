import { requirePageRole } from '@/server/auth/require-role'
import { Pos } from '@/components/pos/pos'

export const metadata = { title: 'Caja' }

export default async function PosPage() {
  const actor = await requirePageRole(['admin', 'cajero'])
  return <Pos cashierName={actor.name} />
}
