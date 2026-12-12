import { cn } from '@/lib/utils'

export function Card({ className, ...p }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('rounded-2xl border border-cacao/10 bg-white', className)} {...p} />
}

type Tone = 'neutral' | 'ok' | 'warn' | 'bad' | 'promo' | 'info'
const tones: Record<Tone, string> = {
  neutral: 'bg-vainilla-50 text-cacao',
  ok: 'bg-[#e4f3e8] text-[#1d5c33]',
  warn: 'bg-mango text-cacao',
  bad: 'bg-fresa/10 text-fresa',
  promo: 'bg-mango text-cacao',
  info: 'bg-hielo-50 text-cacao',
}
export function Badge({ tone = 'neutral', className, ...p }: React.HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
  return <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold', tones[tone], className)} {...p} />
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-cacao md:text-[28px]">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-canela">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

export function EmptyState({ title, body, action }: { title: string; body?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-cacao/20 bg-vainilla-50/50 px-6 py-12 text-center">
      <p className="font-semibold text-cacao">{title}</p>
      {body && <p className="max-w-md text-sm text-canela">{body}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-xl bg-vainilla-100/60', className)} aria-hidden />
}

export function Table({ className, ...p }: React.TableHTMLAttributes<HTMLTableElement>) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-cacao/10 bg-white">
      <table className={cn('w-full text-left text-sm', className)} {...p} />
    </div>
  )
}
export const Th = ({ className, ...p }: React.ThHTMLAttributes<HTMLTableCellElement>) => (
  <th className={cn('border-b border-cacao/10 bg-vainilla-50/60 px-4 py-3 font-semibold text-canela', className)} {...p} />
)
export const Td = ({ className, ...p }: React.TdHTMLAttributes<HTMLTableCellElement>) => (
  <td className={cn('border-b border-cacao/5 px-4 py-3 align-middle', className)} {...p} />
)
