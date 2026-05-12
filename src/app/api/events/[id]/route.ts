// src/app/api/events/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/middleware/auth'
import { EventService } from '@/services/eventService'
import { updateEventSchema } from '@/lib/validation/schemas'
import type { JwtPayload } from '@/types'

type Context = { admin: JwtPayload; params?: Record<string, string> }

export const GET = withAuth(async (_req: NextRequest, { params }: Context) => {
  const event = await EventService.findById(params?.id ?? '')
  if (!event) {
    return NextResponse.json({ success: false, error: 'Evento não encontrado.' }, { status: 404 })
  }
  return NextResponse.json({ success: true, data: event })
})

export const PATCH = withAuth(async (req: NextRequest, { params }: Context) => {
  let body: unknown
  try { body = await req.json() } catch {
    return NextResponse.json({ success: false, error: 'Body inválido.' }, { status: 400 })
  }

  const parsed = updateEventSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.errors[0].message }, { status: 400 })
  }

  const event = await EventService.update(params?.id ?? '', parsed.data)
  return NextResponse.json({ success: true, data: event })
})

export const DELETE = withAuth(async (_req: NextRequest, { params }: Context) => {
  await EventService.delete(params?.id ?? '')
  return NextResponse.json({ success: true, message: 'Evento excluído.' })
})
