'use client'

import { Button } from '@/components/ui/button'

export default function PanelError({ retry }: { retry: () => void }) {
  return (
    <section role="alert" className="mx-auto max-w-md px-5 py-16 text-center">
      <h1 className="text-xl font-bold">No pudimos cargar esta sección</h1>
      <p className="my-4 text-canela">Revisa tu conexión y vuelve a intentarlo. Si estabas cobrando, consulta las facturas antes de repetir el pago.</p>
      <Button onClick={retry}>Volver a intentar</Button>
    </section>
  )
}
