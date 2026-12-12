import { forwardRef, useId } from 'react'
import { cn } from '@/lib/utils'

const base =
  'w-full rounded-xl border border-cacao/20 bg-white px-3 text-[15px] text-cacao placeholder:text-canela/70 focus:border-fresa focus:outline-none focus:ring-2 focus:ring-fresa/20 disabled:bg-vainilla-50'

export const Input = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...p }, ref) {
  return <input ref={ref} className={cn(base, 'min-h-11', className)} {...p} />
})

export const Select = forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(function Select({ className, ...p }, ref) {
  return <select ref={ref} className={cn(base, 'min-h-11 pr-8', className)} {...p} />
})

export const Textarea = forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea({ className, ...p }, ref) {
  return <textarea ref={ref} className={cn(base, 'min-h-24 py-2', className)} {...p} />
})

/** Etiqueta + control + ayuda/error. El control recibe el id generado. */
export function Field({
  label,
  hint,
  error,
  children,
  className,
}: {
  label: string
  hint?: string
  error?: string
  className?: string
  children: (id: string, describedBy?: string) => React.ReactNode
}) {
  const id = useId()
  const describedBy = error ? `${id}-err` : hint ? `${id}-hint` : undefined
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-sm font-semibold text-cacao">
        {label}
      </label>
      {children(id, describedBy)}
      {error ? (
        <p id={`${id}-err`} className="text-sm text-fresa" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-sm text-canela">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
