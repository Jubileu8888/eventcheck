// src/app/api/qr/[eventId]/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/middleware/auth'
import { QrService } from '@/services/qrService'
import { EventService } from '@/services/eventService'
import type { JwtPayload } from '@/types'

type Context = { admin: JwtPayload; params?: Record<string, string> }

// GET /api/qr/:eventId — gera um novo token QR (usado pelo display do evento)
export const GET = withAuth(async (_req: NextRequest, { params }: Context) => {
  const eventId = params?.eventId ?? ''

  const event = await EventService.findById(eventId)
  if (!event) {
    return NextResponse.json({ success: false, error: 'Evento não encontrado.' }, { status: 404 })
  }

  if (event.status !== 'ACTIVE') {
    return NextResponse.json({ success: false, error: 'Evento não está ativo.' }, { status: 400 })
  }

  const qrData = await QrService.generateToken(eventId)

  return NextResponse.json({
    success: true,
    data: {
      token: qrData.token,
      qrCodeDataUrl: qrData.qrCodeDataUrl,
      expiresAt: qrData.expiresAt.toISOString(),
      scanUrl: qrData.scanUrl,
      ttl: Number(process.env.QR_TOKEN_TTL_SECONDS ?? 15),
    },
  })
})
