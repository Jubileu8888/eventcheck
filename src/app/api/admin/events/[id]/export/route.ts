// src/app/api/admin/events/[id]/export/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/middleware/auth'
import { CheckinService } from '@/services/checkinService'
import type { JwtPayload } from '@/types'

type Context = { admin: JwtPayload; params?: Record<string, string> }

export const GET = withAuth(async (_req: NextRequest, { params }: Context) => {
  const csv = await CheckinService.exportCsv(params?.id ?? '')
  return new NextResponse(csv, {
    headers: {
      'Content-Type': 'text/csv',
      'Content-Disposition': `attachment; filename="checkins-${params?.id}.csv"`,
    },
  })
})
