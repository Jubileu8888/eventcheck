// src/app/api/admin/stats/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/middleware/auth'
import { EventService } from '@/services/eventService'
import type { JwtPayload } from '@/types'

export const GET = withAuth(async (_req: NextRequest, _ctx: { admin: JwtPayload }) => {
  const stats = await EventService.getDashboardStats()
  return NextResponse.json({ success: true, data: stats })
})
