import { NextResponse } from 'next/server'
import { getClient } from '@/server/db/client'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const rs = await getClient().execute('SELECT COUNT(*) AS n FROM invoices')
    return NextResponse.json({ ok: true, db: 'turso', invoices: Number(rs.rows[0].n) })
  } catch {
    return NextResponse.json({ ok: false }, { status: 503 })
  }
}
