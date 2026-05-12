// src/services/checkinService.ts
import prisma from '@/lib/db/prisma'
import { QrService } from './qrService'
import type { CheckinRequest, CheckinResponse } from '@/types'

export class CheckinService {
  /**
   * Processa um check-in com todas as camadas de validação:
   * 1. Evento existe e está ativo
   * 2. Token QR válido e não expirado
   * 3. deviceId único por evento (prevenção de duplicatas)
   * 4. Capacidade máxima não excedida
   */
  static async processCheckin(
    request: CheckinRequest,
    ipAddress: string,
    userAgent: string | null
  ): Promise<CheckinResponse> {
    const { eventId, deviceId, token, fingerprint } = request

    // ── 1. Valida evento ───────────────────────────────────────────────────
    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: { _count: { select: { checkins: true } } },
    })

    if (!event) {
      return { success: false, message: 'Evento não encontrado.' }
    }

    if (event.status !== 'ACTIVE') {
      return {
        success: false,
        message: event.status === 'ENDED'
          ? 'Este evento já foi encerrado.'
          : 'Este evento não está aceitando check-ins no momento.',
      }
    }

    // ── 2. Valida token QR ────────────────────────────────────────────────
    const isValidToken = await QrService.validateToken(eventId, token)

    if (!isValidToken) {
      await this.logDeviceAction(deviceId, eventId, ipAddress, userAgent, 'TOKEN_EXPIRED')
      return {
        success: false,
        message: 'QR Code expirado. Por favor, escaneie o código atualizado na tela.',
      }
    }

    // ── 3. Verifica duplicidade (deviceId por evento) ──────────────────────
    const existingCheckin = await prisma.checkin.findUnique({
      where: { eventId_deviceId: { eventId, deviceId } },
    })

    if (existingCheckin) {
      await this.logDeviceAction(deviceId, eventId, ipAddress, userAgent, 'CHECKIN_DUPLICATE')
      return {
        success: false,
        alreadyCheckedIn: true,
        message: 'Você já foi contabilizado neste evento! 🎉',
      }
    }

    // ── 4. Verifica capacidade máxima ─────────────────────────────────────
    if (event.maxCapacity && event._count.checkins >= event.maxCapacity) {
      return {
        success: false,
        message: 'Capacidade máxima do evento atingida.',
      }
    }

    // ── 5. Registra check-in ──────────────────────────────────────────────
    const checkin = await prisma.checkin.create({
      data: {
        eventId,
        deviceId,
        ipAddress,
        userAgent,
        fingerprint: fingerprint ?? null,
      },
    })

    const totalCount = event._count.checkins + 1

    await this.logDeviceAction(deviceId, eventId, ipAddress, userAgent, 'CHECKIN_SUCCESS')

    return {
      success: true,
      message: `Bem-vindo ao ${event.name}! ✅`,
      checkinId: checkin.id,
      totalCount,
    }
  }

  /**
   * Registra ação de dispositivo para auditoria e análise de padrões.
   */
  private static async logDeviceAction(
    deviceId: string,
    eventId: string,
    ipAddress: string,
    userAgent: string | null,
    action: 'CHECKIN_SUCCESS' | 'CHECKIN_DUPLICATE' | 'TOKEN_EXPIRED' | 'TOKEN_INVALID' | 'RATE_LIMITED' | 'CHECKIN_BLOCKED' | 'SCAN_ATTEMPT'
  ) {
    await prisma.deviceLog.create({
      data: { deviceId, eventId, ipAddress, userAgent, action },
    }).catch(console.error)
  }

  /**
   * Retorna o total de check-ins de um evento.
   */
  static async getEventCount(eventId: string): Promise<number> {
    return prisma.checkin.count({ where: { eventId } })
  }

  /**
   * Retorna analytics básicos de um evento.
   */
  static async getEventAnalytics(eventId: string) {
    const [totalCheckins, checkinsOverTime, uniqueIPs] = await Promise.all([
      prisma.checkin.count({ where: { eventId } }),
      prisma.$queryRaw<Array<{ hour: string; count: bigint }>>`
        SELECT 
          DATE_FORMAT(checked_in_at, '%Y-%m-%d %H:00') as hour,
          COUNT(*) as count
        FROM checkins
        WHERE event_id = ${eventId}
        GROUP BY hour
        ORDER BY hour ASC
        LIMIT 48
      `,
      prisma.checkin.groupBy({
        by: ['ipAddress'],
        where: { eventId },
        _count: true,
      }).then(r => r.length),
    ])

    return {
      totalCheckins,
      checkinsOverTime: checkinsOverTime.map(r => ({
        hour: r.hour,
        count: Number(r.count),
      })),
      uniqueIPs,
    }
  }

  /**
   * Exporta check-ins de um evento em formato CSV.
   */
  static async exportCsv(eventId: string): Promise<string> {
    const checkins = await prisma.checkin.findMany({
      where: { eventId },
      orderBy: { checkedInAt: 'asc' },
      select: {
        id: true,
        deviceId: true,
        ipAddress: true,
        checkedInAt: true,
        fingerprint: true,
      },
    })

    const header = 'ID,Device ID,IP Address,Checked In At,Fingerprint\n'
    const rows = checkins.map(c =>
      [
        c.id,
        c.deviceId,
        c.ipAddress,
        c.checkedInAt.toISOString(),
        c.fingerprint ?? '',
      ].join(',')
    ).join('\n')

    return header + rows
  }
}
