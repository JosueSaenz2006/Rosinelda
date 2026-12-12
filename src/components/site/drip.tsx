import { cn } from '@/lib/utils'

// Gotas de salsa: [centro x, radio, largo] sobre un lienzo de 1440 × 96.
const DROPS: [number, number, number][] = [
  [70, 14, 30], [190, 18, 56], [330, 11, 22], [470, 16, 44], [610, 20, 64], [760, 12, 26],
  [880, 17, 50], [1030, 13, 32], [1160, 19, 60], [1300, 12, 28], [1395, 15, 40],
]
const BAND = 22

function dripPath() {
  let d = `M0 0 V${BAND}`
  for (const [x, r, len] of DROPS) {
    const s = 10
    d += ` L${x - r - s} ${BAND} C${x - r} ${BAND} ${x - r} ${BAND + 4} ${x - r} ${BAND + 10}`
    d += ` L${x - r} ${BAND + len} A${r} ${r} 0 0 0 ${x + r} ${BAND + len}`
    d += ` L${x + r} ${BAND + 10} C${x + r} ${BAND + 4} ${x + r} ${BAND} ${x + r + s} ${BAND}`
  }
  return `${d} L1440 ${BAND} V0 Z`
}
const PATH = dripPath()

/** Borde de salsa de fresa que gotea sobre la sección siguiente. Es el único gesto animado del sitio. */
export function Drip({ className, color = '#BB1F34' }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 1440 96" preserveAspectRatio="none" aria-hidden className={cn('drip block h-12 w-full md:h-20', className)}>
      <path fill={color} d={PATH} />
    </svg>
  )
}
