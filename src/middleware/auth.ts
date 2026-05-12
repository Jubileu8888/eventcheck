// src/middleware/auth.ts
import { NextRequest, NextResponse } from 'next/server'
import { verifyToken, extractTokenFromHeader } from '@/lib/auth/jwt'
import type { JwtPayload } from '@/types'

export type AuthenticatedRequest = NextRequest & {
  admin: JwtPayload
}

export function withAuth(
  handler: (req: NextRequest, context: { admin: JwtPayload; params?: Record<string, string> }) => Promise<NextResponse>
) {
  return async (req: NextRequest, context?: { params?: Record<string, string> }) => {
    const authHeader = req.headers.get('authorization')
    const token = extractTokenFromHeader(authHeader)

    if (!token) {
      return NextResponse.json(
        { success: false, error: 'Token de autenticação requerido.' },
        { status: 401 }
      )
    }

    const payload = await verifyToken(token)
    if (!payload) {
      return NextResponse.json(
        { success: false, error: 'Token inválido ou expirado.' },
        { status: 401 }
      )
    }

    return handler(req, { admin: payload, params: context?.params })
  }
}

export function withSuperAdmin(
  handler: (req: NextRequest, context: { admin: JwtPayload; params?: Record<string, string> }) => Promise<NextResponse>
) {
  return withAuth(async (req, context) => {
    if (context.admin.role !== 'SUPER_ADMIN') {
      return NextResponse.json(
        { success: false, error: 'Acesso negado. Requer permissão de Super Admin.' },
        { status: 403 }
      )
    }
    return handler(req, context)
  })
}
