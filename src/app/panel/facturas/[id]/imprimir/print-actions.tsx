'use client'
import { useEffect } from 'react'
import { Printer } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function PrintActions() {
  useEffect(() => {
    // Abre el diálogo de impresión apenas carga la página (se abre desde la caja en otra pestaña).
    const t = setTimeout(() => window.print(), 400)
    return () => clearTimeout(t)
  }, [])
  return (
    <div className="no-print mx-auto mb-4 flex w-[80mm] justify-between gap-2">
      <Button variant="ghost" size="sm" onClick={() => window.close()}>
        Cerrar
      </Button>
      <Button size="sm" onClick={() => window.print()}>
        <Printer className="size-4" aria-hidden /> Imprimir
      </Button>
    </div>
  )
}
