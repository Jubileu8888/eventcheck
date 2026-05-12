// src/app/api/admin/events/[id]/logs/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/middleware/auth'
import prisma from '@/lib/db/prisma'
import type { JwtPayload } from '@/types'

type Context = { admin: JwtPayload; params?: Record<string, string> }

export const GET = withAuth(async (req: NextRequest, { params }: Context) => {
  const url = new URL(req.url)
  const limit = Math.min(200, Number(url.searchParams.get('limit') ?? 100))

  const logs = await prisma.deviceLog.findMany({
    where: { eventId: params?.id ?? '' },
    orderBy: { createdAt: 'desc' },
    take: limit,
    select: {
      id: true,
      deviceId: true,
      ipAddress: true,
      action: true,
      createdAt: true,
    },
  })

  return NextResponse.json({ success: true, data: logs })
})
