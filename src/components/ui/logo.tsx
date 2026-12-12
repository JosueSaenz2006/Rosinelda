import Image from 'next/image'
import { cn } from '@/lib/utils'

/** "Rosinelda" siempre como el SVG oficial, nunca escrito con una fuente (Guía visual). */
export function Logo({ className, priority }: { className?: string; priority?: boolean }) {
  return (
    <Image
      src="/brand/rosinelda-logo.svg"
      alt="La Rosinelda"
      width={568}
      height={591}
      priority={priority}
      className={cn('h-auto w-20', className)}
    />
  )
}
