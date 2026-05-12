// src/app/api/events/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/middleware/auth'
import { EventService } from '@/services/eventService'
import { createEventSchema } from '@/lib/validation/schemas'
import type { JwtPayload } from '@/types'

export const GET = withAuth(async (_req: NextRequest, { admin }: { admin: JwtPayload }) => {
  const events = await EventService.findAll()
  return NextResponse.json({ success: true, data: events })
})

export const POST = withAuth(async (req: NextRequest, { admin }: { admin: JwtPayload }) => {
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ success: false, error: 'Body inválido.' }, { status: 400 })
  }

  const parsed = createEventSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: parsed.error.errors[0].message },
      { status: 400 }
    )
  }

  const event = await EventService.create(parsed.data, admin.adminId)
  return NextResponse.json({ success: true, data: event }, { status: 201 })
})
