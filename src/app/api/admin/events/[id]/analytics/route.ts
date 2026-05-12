// src/app/api/admin/events/[id]/analytics/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/middleware/auth'
import { CheckinService } from '@/services/checkinService'
import type { JwtPayload } from '@/types'

type Context = { admin: JwtPayload; params?: Record<string, string> }

export const GET = withAuth(async (_req: NextRequest, { params }: Context) => {
  const analytics = await CheckinService.getEventAnalytics(params?.id ?? '')
  return NextResponse.json({ success: true, data: analytics })
})
