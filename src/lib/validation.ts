import { z } from 'zod'

// Esquemas compartidos entre formularios (cliente) y Route Handlers (servidor).

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Correo inválido'),
  password: z.string().min(1, 'Escribe la contraseña'),
})

const customerSchema = z.object({
  name: z.string().trim().min(2, 'Escribe el nombre del cliente con al menos dos caracteres.').max(120, 'El nombre admite hasta 120 caracteres.'),
  idNumber: z.string().trim().regex(/^\d{10}(\d{3})?$/, 'Cédula (10 dígitos) o RUC (13 dígitos)'),
  email: z.string().trim().email('Revisa el correo del cliente.').max(120, 'El correo admite hasta 120 caracteres.').optional().or(z.literal('').transform(() => undefined)),
  address: z.string().trim().max(200, 'La dirección admite hasta 200 caracteres.').optional().or(z.literal('').transform(() => undefined)),
})

export const paymentSchema = z.discriminatedUnion('method', [
  z.object({ method: z.literal('efectivo'), cashReceivedCents: z.number().int().min(0).max(100_000_00) }),
  z.object({ method: z.literal('tarjeta'), testCard: z.enum(['4242', '0002']) }),
  z.object({
    method: z.literal('transferencia'),
    reference: z.string().trim().regex(/^[A-Za-z0-9]{6,20}$/, 'Referencia de 6 a 20 letras o números'),
  }),
])

export const checkoutSchema = z
  .object({
    checkoutId: z.string().uuid(),
    items: z
      .array(z.object({ productId: z.string().min(1), quantity: z.number().int().min(1).max(99) }))
      .min(1, 'El pedido está vacío')
      .max(50),
    discount: z
      .object({
        type: z.enum(['percent', 'amount']),
        value: z.number().int().min(1),
        reason: z.string().trim().min(3, 'Indica el motivo del descuento').max(120),
      })
      .refine((d) => d.type !== 'percent' || d.value <= 100, { message: 'Máximo 100 %' })
      .optional(),
    promotionId: z.string().min(1).optional(),
    customer: customerSchema.optional(),
    payment: paymentSchema,
  })
  .refine((v) => !(v.discount && v.promotionId), { message: 'Un solo descuento por venta', path: ['discount'] })

export type CheckoutInput = z.infer<typeof checkoutSchema>

export const voidSchema = z.object({ reason: z.string().trim().min(10, 'Mínimo 10 caracteres').max(200) })

export const productSchema = z.object({
  name: z.string().trim().min(2).max(80),
  categoryId: z.string().min(1, 'Elige una categoría'),
  description: z.string().trim().max(400).optional().nullable(),
  priceCents: z.number().int().min(0).max(1_000_00),
  active: z.boolean(),
  featured: z.boolean(),
})

export const categorySchema = z.object({ name: z.string().trim().min(2).max(40), sortOrder: z.number().int().min(0).max(999) })

export const recipeSchema = z.object({
  items: z
    .array(z.object({ supplyId: z.string().min(1), quantity: z.number().int().min(1).max(100_000) }))
    .max(20)
    .refine((items) => new Set(items.map((i) => i.supplyId)).size === items.length, { message: 'Insumo repetido en la receta' }),
})

export const supplySchema = z.object({
  name: z.string().trim().min(2).max(60),
  unit: z.enum(['g', 'ml', 'unidad']),
  minStock: z.number().int().min(0).max(10_000_000),
  active: z.boolean(),
})

export const supplyCreateSchema = supplySchema.extend({ stock: z.number().int().min(0).max(10_000_000) })

export const movementSchema = z
  .object({
    type: z.enum(['ingreso', 'ajuste']),
    quantity: z.number().int().refine((n) => n !== 0, 'La cantidad no puede ser 0'),
    note: z.string().trim().max(200).optional(),
  })
  .refine((m) => m.type !== 'ingreso' || m.quantity > 0, { message: 'Un ingreso suma stock', path: ['quantity'] })
  .refine((m) => m.type !== 'ajuste' || (m.note && m.note.length >= 3), { message: 'Explica el ajuste', path: ['note'] })

export const promotionSchema = z
  .object({
    title: z.string().trim().min(3).max(80),
    description: z.string().trim().max(300).optional().nullable(),
    discountPercent: z.number().int().min(1).max(100).nullable(),
    productId: z.string().min(1).nullable(),
    startsAt: z.number().int().nullable(),
    endsAt: z.number().int().nullable(),
    active: z.boolean(),
  })
  .refine((p) => !(p.startsAt && p.endsAt) || p.endsAt > p.startsAt, { message: 'La fecha final debe ser posterior', path: ['endsAt'] })

export const SETTINGS_KEYS = [
  'iva_rate_bp', 'business_name', 'tagline', 'about', 'address', 'phone', 'whatsapp', 'instagram', 'facebook', 'opening_hours', 'demo_notice',
] as const
export type SettingKey = (typeof SETTINGS_KEYS)[number]

export const settingsSchema = z.object({
  iva_rate_bp: z.coerce.number().int().min(0).max(5000).transform(String),
  business_name: z.string().trim().min(2).max(80),
  tagline: z.string().trim().max(140),
  about: z.string().trim().max(1200),
  address: z.string().trim().max(200),
  phone: z.string().trim().max(40),
  whatsapp: z.string().trim().max(40),
  instagram: z.string().trim().max(120),
  facebook: z.string().trim().max(120),
  opening_hours: z.string().trim().max(300),
  demo_notice: z.enum(['0', '1']),
}).partial()

export function zodDetails(error: z.ZodError) {
  return error.issues.map((i) => ({ path: i.path.join('.'), message: i.message }))
}
