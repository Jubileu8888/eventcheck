// src/app/api/events/[id]/status/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/middleware/auth'
import { EventService } from '@/services/eventService'
import { z } from 'zod'
import type { JwtPayload } from '@/types'

const schema = z.object({
  status: z.enum(['DRAFT', 'ACTIVE', 'PAUSED', 'ENDED']),
})

type Context = { admin: JwtPayload; params?: Record<string, string> }

export const PATCH = withAuth(async (req: NextRequest, { params }: Context) => {
  let body: unknown
  try { body = await req.json() } catch {
    return NextResponse.json({ success: false, error: 'Body inválido.' }, { status: 400 })
  }

  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.errors[0].message }, { status: 400 })
  }

  const event = await EventService.updateStatus(params?.id ?? '', parsed.data.status)
  return NextResponse.json({ success: true, data: event })
})
