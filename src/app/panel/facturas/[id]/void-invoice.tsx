'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Field, Textarea } from '@/components/ui/field'
import { api } from '@/lib/api-client'

export function VoidInvoice({ invoiceId, display }: { invoiceId: string; display: string }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (reason.trim().length < 10) return setError('Escribe un motivo de al menos 10 caracteres.')
    setBusy(true)
    setError(null)
    try {
      await api(`/api/invoices/${invoiceId}/void`, { method: 'POST', json: { reason: reason.trim() } })
      toast.success(`Factura ${display} anulada. El inventario se devolvió.`)
      setOpen(false)
      router.refresh()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Button variant="danger" onClick={() => setOpen(true)}>
        Anular factura
      </Button>
      <Dialog open={open} onClose={() => !busy && setOpen(false)} title={`¿Anular la factura ${display}?`} description="La venta queda anulada, el inventario consumido vuelve al stock y el número no se reutiliza. No se puede deshacer.">
        <form onSubmit={submit} className="flex flex-col gap-4">
          <Field label="Motivo de la anulación" error={error ?? undefined}>
            {(id, d) => <Textarea id={id} aria-describedby={d} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={200} autoFocus placeholder="Ej. El cliente pidió otro producto" />}
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)} disabled={busy}>
              Cancelar
            </Button>
            <Button type="submit" loading={busy}>
              Anular factura
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  )
}
