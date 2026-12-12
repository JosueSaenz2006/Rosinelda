'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Field, Input } from '@/components/ui/field'
import { api } from '@/lib/api-client'

export function LoginForm({ next }: { next?: string }) {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    setLoading(true)
    setError(null)
    try {
      const r = await api<{ redirectTo: string; role: string }>('/api/auth/login', {
        method: 'POST',
        json: { email: fd.get('email'), password: fd.get('password') },
      })
      const dest = next && (r.role === 'admin' || next.startsWith('/panel/pos') || next.startsWith('/panel/facturas')) ? next : r.redirectTo
      router.replace(dest)
      router.refresh()
    } catch (err) {
      setError((err as Error).message)
      setLoading(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-4" noValidate>
      <Field label="Correo">{(id) => <Input id={id} name="email" type="email" autoComplete="username" required autoFocus />}</Field>
      <Field label="Contraseña">{(id) => <Input id={id} name="password" type="password" autoComplete="current-password" required />}</Field>
      {error && (
        <p role="alert" className="rounded-xl bg-fresa/10 px-3 py-2 text-sm text-fresa">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" loading={loading}>
        Entrar
      </Button>
    </form>
  )
}
