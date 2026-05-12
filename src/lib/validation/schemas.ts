// src/lib/validation/schemas.ts
import { z } from 'zod'

export const loginSchema = z.object({
  email: z.string().email('Email inválido.').toLowerCase(),
  password: z.string().min(6, 'Senha deve ter pelo menos 6 caracteres.'),
})

export const createEventSchema = z.object({
  name: z.string().min(3, 'Nome deve ter pelo menos 3 caracteres.').max(100),
  description: z.string().max(1000).optional(),
  location: z.string().max(200).optional(),
  startsAt: z.string().datetime({ message: 'Data de início inválida.' }),
  endsAt: z.string().datetime().optional(),
  maxCapacity: z.number().int().positive().optional(),
})

export const updateEventSchema = createEventSchema.partial().extend({
  status: z.enum(['DRAFT', 'ACTIVE', 'PAUSED', 'ENDED']).optional(),
})

export const checkinSchema = z.object({
  eventId: z.string().uuid('ID do evento inválido.'),
  deviceId: z.string().uuid('Device ID inválido.'),
  token: z.string().uuid('Token QR inválido.'),
  fingerprint: z.string().max(64).optional(),
})

export type LoginInput = z.infer<typeof loginSchema>
export type CreateEventInput = z.infer<typeof createEventSchema>
export type UpdateEventInput = z.infer<typeof updateEventSchema>
export type CheckinInput = z.infer<typeof checkinSchema>
