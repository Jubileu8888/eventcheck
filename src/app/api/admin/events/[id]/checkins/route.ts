// src/app/api/admin/events/[id]/checkins/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/middleware/auth'
import prisma from '@/lib/db/prisma'
import type { JwtPayload } from '@/types'

type Context = { admin: JwtPayload; params?: Record<string, string> }

export const GET = withAuth(async (req: NextRequest, { params }: Context) => {
  const url = new URL(req.url)
  const page = Math.max(1, Number(url.searchParams.get('page') ?? 1))
  const limit = Math.min(100, Math.max(10, Number(url.searchParams.get('limit') ?? 50)))
  const skip = (page - 1) * limit

  const [checkins, total] = await Promise.all([
    prisma.checkin.findMany({
      where: { eventId: params?.id ?? '' },
      orderBy: { checkedInAt: 'desc' },
      skip,
      take: limit,
      select: {
        id: true,
        deviceId: true,
        ipAddress: true,
        checkedInAt: true,
        fingerprint: true,
      },
    }),
    prisma.checkin.count({ where: { eventId: params?.id ?? '' } }),
  ])

  return NextResponse.json({
    success: true,
    data: {
      checkins,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    },
  })
})
