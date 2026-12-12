'use client'
import { useEffect, useId, useRef } from 'react'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

/** Al montar una hoja móvil, el navegador limita el foco al diálogo y lo devuelve al cerrar. */
export function openMobileDialog(dialog: HTMLDialogElement | null) {
  if (!dialog) return
  const desktop = window.matchMedia('(min-width: 1024px)')
  const closeOnDesktop = () => {
    if (desktop.matches) dialog.close()
  }
  dialog.showModal()
  desktop.addEventListener('change', closeOnDesktop)
  return () => {
    desktop.removeEventListener('change', closeOnDesktop)
    dialog.close()
  }
}

/** Modal accesible sobre <dialog> nativo: foco atrapado, Esc cierra, fondo inerte. */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  className,
}: {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  children: React.ReactNode
  className?: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose()
      }}
      aria-labelledby={titleId}
      aria-describedby={description ? `${titleId}-desc` : undefined}
      className={cn(
        'm-auto w-[min(100vw-1.5rem,34rem)] rounded-3xl border-0 bg-white p-0 text-cacao shadow-2xl backdrop:bg-cacao/40 backdrop:backdrop-blur-[2px]',
        className,
      )}
    >
      {open && (
        <div className="p-6">
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <h2 id={titleId} className="text-xl font-bold">
                {title}
              </h2>
              {description && <p id={`${titleId}-desc`} className="mt-1 text-sm text-canela">{description}</p>}
            </div>
            <button onClick={onClose} className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-vainilla-50" aria-label="Cerrar">
              <X className="size-5" />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  )
}
