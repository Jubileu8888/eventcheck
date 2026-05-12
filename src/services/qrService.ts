// src/services/qrService.ts
import QRCode from 'qrcode'
import { v4 as uuidv4 } from 'uuid'
import prisma from '@/lib/db/prisma'
import type { QrTokenData } from '@/types'

const TOKEN_TTL = Number(process.env.QR_TOKEN_TTL_SECONDS ?? 15)
const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'

export class QrService {
  /**
   * Gera um novo token QR para um evento e invalida o anterior.
   * O token expira em TOKEN_TTL segundos para evitar compartilhamento.
   */
  static async generateToken(eventId: string): Promise<QrTokenData> {
    const token = uuidv4()
    const expiresAt = new Date(Date.now() + TOKEN_TTL * 1000)

    // Invalida tokens anteriores ativos do evento (cleanup)
    await prisma.qrToken.deleteMany({
      where: {
        eventId,
        expiresAt: { lt: new Date() },
      },
    })

    // Cria novo token
    await prisma.qrToken.create({
      data: { eventId, token, expiresAt },
    })

    const scanUrl = `${APP_URL}/scan/${eventId}?token=${token}`

    const qrCodeDataUrl = await QRCode.toDataURL(scanUrl, {
      errorCorrectionLevel: 'M',
      type: 'image/png',
      width: 400,
      margin: 2,
      color: {
        dark: '#1a1a2e',
        light: '#ffffff',
      },
    })

    return { token, eventId, expiresAt, qrCodeDataUrl, scanUrl }
  }

  /**
   * Valida se um token existe, pertence ao evento e não expirou.
   */
  static async validateToken(eventId: string, token: string): Promise<boolean> {
    const qrToken = await prisma.qrToken.findFirst({
      where: {
        token,
        eventId,
        expiresAt: { gt: new Date() },
        isUsed: false,
      },
    })
    return !!qrToken
  }

  /**
   * Retorna quantos segundos restam antes do token expirar.
   */
  static async getTokenTTL(token: string): Promise<number | null> {
    const qrToken = await prisma.qrToken.findUnique({
      where: { token },
      select: { expiresAt: true },
    })
    if (!qrToken) return null
    const remainingMs = qrToken.expiresAt.getTime() - Date.now()
    return Math.max(0, Math.floor(remainingMs / 1000))
  }
}
