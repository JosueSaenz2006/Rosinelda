'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Field, Input } from '@/components/ui/field'
import { api } from '@/lib/api-client'

export function NewCategory({ nextOrder }: { nextOrder: number }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(undefined)
    try {
      await api('/api/categories', { method: 'POST', json: { name: name.trim(), sortOrder: nextOrder } })
      toast.success(`Categoría "${name.trim()}" creada`)
      setOpen(false)
      setName('')
      router.refresh()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        Nueva categoría
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Nueva categoría" description="Aparece en la caja y en el menú público.">
        <form onSubmit={submit} className="flex flex-col gap-4">
          <Field label="Nombre" error={error}>
            {(id, d) => <Input id={id} aria-describedby={d} value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={40} autoFocus />}
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={busy}>
              Crear categoría
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  )
}
