// src/types/index.ts

// ─── Auth ─────────────────────────────────────────────────────────────────────
export interface JwtPayload {
  adminId: string
  email: string
  role: AdminRole
  iat?: number
  exp?: number
}

export type AdminRole = 'SUPER_ADMIN' | 'ADMIN' | 'OPERATOR'

// ─── Events ───────────────────────────────────────────────────────────────────
export type EventStatus = 'DRAFT' | 'ACTIVE' | 'PAUSED' | 'ENDED'

export interface EventDTO {
  id: string
  name: string
  description: string | null
  location: string | null
  startsAt: Date
  endsAt: Date | null
  status: EventStatus
  maxCapacity: number | null
  slug: string
  createdAt: Date
  _count?: {
    checkins: number
  }
}

export interface CreateEventInput {
  name: string
  description?: string
  location?: string
  startsAt: string
  endsAt?: string
  maxCapacity?: number
}

export interface UpdateEventInput extends Partial<CreateEventInput> {
  status?: EventStatus
}

// ─── Checkin ──────────────────────────────────────────────────────────────────
export interface CheckinRequest {
  eventId: string
  deviceId: string
  token: string
  fingerprint?: string
}

export interface CheckinResponse {
  success: boolean
  message: string
  alreadyCheckedIn?: boolean
  checkinId?: string
  totalCount?: number
}

// ─── QR Token ─────────────────────────────────────────────────────────────────
export interface QrTokenData {
  token: string
  eventId: string
  expiresAt: Date
  qrCodeDataUrl: string
  scanUrl: string
}

// ─── Realtime Events ──────────────────────────────────────────────────────────
export interface RealtimeCheckinEvent {
  eventId: string
  totalCount: number
  timestamp: string
}

export interface RealtimeQrRefreshEvent {
  eventId: string
  token: string
  qrCodeDataUrl: string
  expiresAt: string
}

// ─── Analytics ────────────────────────────────────────────────────────────────
export interface EventAnalytics {
  eventId: string
  eventName: string
  totalCheckins: number
  checkinsPerHour: Array<{ hour: string; count: number }>
  checkinsPerMinute: Array<{ minute: string; count: number }>
  uniqueIPs: number
  peakHour: string | null
}

// ─── API Response ─────────────────────────────────────────────────────────────
export interface ApiResponse<T = unknown> {
  success: boolean
  data?: T
  error?: string
  message?: string
}
