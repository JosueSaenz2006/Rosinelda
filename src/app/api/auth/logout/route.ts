import { NextResponse } from 'next/server'
import { clearSessionCookie } from '@/server/auth/session'

export async function POST() {
  await clearSessionCookie()
  return new NextResponse(null, { status: 303, headers: { Location: '/login' } })
}
