export type PosProduct = {
  id: string; name: string; categoryId: string; categoryName: string; priceCents: number; imageUrl: string | null; servings: number; featured: boolean
}
export type PosPromotion = { id: string; title: string; discountPercent: number; productId: string | null; productName: string | null }
export type PosCatalog = { categories: { id: string; name: string }[]; products: PosProduct[]; ivaRateBp: number; promotions: PosPromotion[] }
export type CartLine = { productId: string; quantity: number }
export type DiscountState =
  | { kind: 'none' }
  | { kind: 'promo'; promotionId: string }
  | { kind: 'percent' | 'amount'; value: number; reason: string }
export type SaleResult = {
  saleId: string; invoiceId: string; invoiceNumber: number; invoiceDisplay: string
  totals: { subtotalCents: number; discountCents: number; taxableCents: number; ivaRateBp: number; ivaCents: number; totalCents: number }
  changeCents?: number
}
