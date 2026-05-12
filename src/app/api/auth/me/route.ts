// src/app/api/auth/me/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/middleware/auth'
import prisma from '@/lib/db/prisma'
import type { JwtPayload } from '@/types'

export const GET = withAuth(async (_req: NextRequest, { admin }: { admin: JwtPayload }) => {
  const dbAdmin = await prisma.admin.findUnique({
    where: { id: admin.adminId },
    select: { id: true, email: true, name: true, role: true, isActive: true },
  })

  if (!dbAdmin || !dbAdmin.isActive) {
    return NextResponse.json({ success: false, error: 'Conta inativa.' }, { status: 401 })
  }

  return NextResponse.json({ success: true, data: dbAdmin })
})
