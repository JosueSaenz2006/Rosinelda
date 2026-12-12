export type RecipeItem = { productId: string; supplyId: string; quantity: number }
export type SupplyStock = { id: string; name: string; unit: string; stock: number }
export type Shortage = { supplyId: string; name: string; unit: string; needed: number; available: number }

/** Consumo total por insumo: Σ (cantidad de línea × cantidad de receta), sumando entre líneas. */
export function aggregateConsumption(
  lines: { productId: string; quantity: number }[],
  recipes: RecipeItem[],
): Map<string, number> {
  const byProduct = new Map<string, RecipeItem[]>()
  for (const r of recipes) byProduct.set(r.productId, [...(byProduct.get(r.productId) ?? []), r])
  const out = new Map<string, number>()
  for (const line of lines) {
    for (const r of byProduct.get(line.productId) ?? []) {
      out.set(r.supplyId, (out.get(r.supplyId) ?? 0) + r.quantity * line.quantity)
    }
  }
  return out
}

export function findShortages(consumption: Map<string, number>, stock: SupplyStock[]): Shortage[] {
  const byId = new Map(stock.map((s) => [s.id, s]))
  const out: Shortage[] = []
  for (const [supplyId, needed] of consumption) {
    const s = byId.get(supplyId)
    const available = s?.stock ?? 0
    if (needed > available) out.push({ supplyId, name: s?.name ?? supplyId, unit: s?.unit ?? '', needed, available })
  }
  return out
}

/** Cuántas unidades de un producto se pueden preparar con el stock actual (0 = agotado). */
export function maxServings(recipe: RecipeItem[], stock: Map<string, number>): number {
  if (recipe.length === 0) return 0
  return Math.min(...recipe.map((r) => Math.floor((stock.get(r.supplyId) ?? 0) / r.quantity)))
}

export function formatQty(qty: number, unit: string): string {
  if (unit === 'g' && Math.abs(qty) >= 1000) return `${(qty / 1000).toLocaleString('es-EC', { maximumFractionDigits: 2 })} kg`
  if (unit === 'ml' && Math.abs(qty) >= 1000) return `${(qty / 1000).toLocaleString('es-EC', { maximumFractionDigits: 2 })} L`
  return `${qty.toLocaleString('es-EC')} ${unit === 'unidad' ? (Math.abs(qty) === 1 ? 'unidad' : 'unidades') : unit}`
}
