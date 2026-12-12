import 'server-only'
import { NextResponse } from 'next/server'
import { ZodError } from 'zod'
import { zodDetails } from '@/lib/validation'

export type ErrorCode =
  | 'NO_AUTENTICADO' | 'PROHIBIDO' | 'NO_ENCONTRADO' | 'SIN_STOCK' | 'PRODUCTO_INACTIVO' | 'YA_ANULADA'
  | 'REFERENCIA_DUPLICADA' | 'PAGO_RECHAZADO' | 'VALIDACION' | 'CONFLICTO' | 'ERROR_INTERNO'

const STATUS: Record<ErrorCode, number> = {
  NO_AUTENTICADO: 401, PROHIBIDO: 403, NO_ENCONTRADO: 404, SIN_STOCK: 409, PRODUCTO_INACTIVO: 409, YA_ANULADA: 409,
  REFERENCIA_DUPLICADA: 409, CONFLICTO: 409, PAGO_RECHAZADO: 402, VALIDACION: 422, ERROR_INTERNO: 500,
}

export class ApiError extends Error {
  constructor(public code: ErrorCode, message: string, public details?: unknown) {
    super(message)
  }
  get status() {
    return STATUS[this.code]
  }
}

export function toErrorResponse(err: unknown): NextResponse {
  if (err instanceof ApiError) {
    return NextResponse.json({ error: { code: err.code, message: err.message, details: err.details ?? null } }, { status: err.status })
  }
  if (err instanceof ZodError) {
    return NextResponse.json(
      { error: { code: 'VALIDACION', message: err.issues[0]?.message ?? 'Datos inválidos', details: zodDetails(err) } },
      { status: 422 },
    )
  }
  console.error('[api] error interno', err)
  return NextResponse.json({ error: { code: 'ERROR_INTERNO', message: 'Ocurrió un error inesperado', details: null } }, { status: 500 })
}

/** Envuelve un Route Handler para responder siempre con el formato de error común. */
export function handler<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args)
    } catch (err) {
      return toErrorResponse(err)
    }
  }
}

export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json()
  } catch {
    throw new ApiError('VALIDACION', 'El cuerpo no es JSON válido')
  }
}
