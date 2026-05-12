// src/app/api/checkin/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { CheckinService } from '@/services/checkinService'
import { checkinSchema } from '@/lib/validation/schemas'
import { consumeCheckinPoint, getClientIp } from '@/lib/security/rateLimiter'

export async function POST(req: NextRequest) {
  const ip = getClientIp(req)
  const userAgent = req.headers.get('user-agent')

  // ── Rate limiting por IP ────────────────────────────────────────────────
  const allowed = await consumeCheckinPoint(ip)
  if (!allowed) {
    return NextResponse.json(
      { success: false, error: 'Muitas requisições. Aguarde um momento.' },
      { status: 429 }
    )
  }

  // ── Validação do body ───────────────────────────────────────────────────
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ success: false, error: 'Dados inválidos.' }, { status: 400 })
  }

  const parsed = checkinSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: parsed.error.errors[0].message },
      { status: 400 }
    )
  }

  // ── Processa check-in ───────────────────────────────────────────────────
  const result = await CheckinService.processCheckin(parsed.data, ip, userAgent)

  // ── Emite evento realtime via Socket.IO (via HTTP para o servidor Socket) ──
  if (result.success && result.totalCount !== undefined) {
    try {
      const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL ?? 'http://localhost:3001'
      await fetch(`${socketUrl}/internal/checkin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-internal-secret': process.env.JWT_SECRET ?? '' },
        body: JSON.stringify({ eventId: parsed.data.eventId, totalCount: result.totalCount }),
      })
    } catch {
      // Falha silenciosa — não bloqueia o check-in
    }
  }

  const status = result.success ? 200 : result.alreadyCheckedIn ? 409 : 400
  return NextResponse.json(result, { status })
}
