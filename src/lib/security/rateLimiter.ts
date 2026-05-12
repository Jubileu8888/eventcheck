// src/lib/security/rateLimiter.ts
import { RateLimiterMemory } from 'rate-limiter-flexible'

// Checkin rate limiter: 5 tentativas por minuto por IP
export const checkinRateLimiter = new RateLimiterMemory({
  points: Number(process.env.RATE_LIMIT_CHECKIN_POINTS ?? 5),
  duration: Number(process.env.RATE_LIMIT_CHECKIN_DURATION ?? 60),
  blockDuration: 60,
})

// Auth rate limiter: 5 tentativas a cada 5 minutos por IP
export const authRateLimiter = new RateLimiterMemory({
  points: Number(process.env.RATE_LIMIT_AUTH_POINTS ?? 5),
  duration: Number(process.env.RATE_LIMIT_AUTH_DURATION ?? 300),
  blockDuration: 300,
})

// QR refresh rate limiter: para proteger o endpoint de geração
export const qrRateLimiter = new RateLimiterMemory({
  points: 30,
  duration: 60,
})

export async function consumeCheckinPoint(ip: string): Promise<boolean> {
  try {
    await checkinRateLimiter.consume(ip)
    return true
  } catch {
    return false
  }
}

export async function consumeAuthPoint(ip: string): Promise<boolean> {
  try {
    await authRateLimiter.consume(ip)
    return true
  } catch {
    return false
  }
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for')
  if (forwarded) {
    return forwarded.split(',')[0].trim()
  }
  return req.headers.get('x-real-ip') ?? '127.0.0.1'
}
