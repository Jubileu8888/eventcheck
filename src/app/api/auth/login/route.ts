// src/app/api/auth/login/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { AuthService } from '@/services/authService'
import { loginSchema } from '@/lib/validation/schemas'
import { consumeAuthPoint, getClientIp } from '@/lib/security/rateLimiter'

export async function POST(req: NextRequest) {
  const ip = getClientIp(req)

  // Rate limiting
  const allowed = await consumeAuthPoint(ip)
  if (!allowed) {
    return NextResponse.json(
      { success: false, error: 'Muitas tentativas. Aguarde alguns minutos.' },
      { status: 429 }
    )
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ success: false, error: 'Body inválido.' }, { status: 400 })
  }

  const parsed = loginSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: parsed.error.errors[0].message },
      { status: 400 }
    )
  }

  const result = await AuthService.login(parsed.data.email, parsed.data.password)

  if (!result.success) {
    return NextResponse.json({ success: false, error: result.error }, { status: 401 })
  }

  return NextResponse.json({
    success: true,
    data: { token: result.token, admin: result.admin },
  })
}
