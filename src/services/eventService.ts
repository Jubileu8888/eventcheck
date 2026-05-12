// src/services/eventService.ts
import prisma from '@/lib/db/prisma'
import type { CreateEventInput, UpdateEventInput, EventStatus } from '@/types'

function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    + '-' + Date.now().toString(36)
}

export class EventService {
  static async create(input: CreateEventInput, adminId: string) {
    const slug = generateSlug(input.name)

    return prisma.event.create({
      data: {
        name: input.name,
        description: input.description ?? null,
        location: input.location ?? null,
        startsAt: new Date(input.startsAt),
        endsAt: input.endsAt ? new Date(input.endsAt) : null,
        maxCapacity: input.maxCapacity ?? null,
        slug,
        status: 'ACTIVE',
        createdBy: adminId,
      },
      include: { _count: { select: { checkins: true } } },
    })
  }

  static async findAll(adminId?: string) {
    return prisma.event.findMany({
      where: adminId ? { createdBy: adminId } : undefined,
      include: { _count: { select: { checkins: true } } },
      orderBy: { createdAt: 'desc' },
    })
  }

  static async findById(id: string) {
    return prisma.event.findUnique({
      where: { id },
      include: { _count: { select: { checkins: true } } },
    })
  }

  static async findBySlug(slug: string) {
    return prisma.event.findUnique({
      where: { slug },
      include: { _count: { select: { checkins: true } } },
    })
  }

  static async update(id: string, input: UpdateEventInput) {
    return prisma.event.update({
      where: { id },
      data: {
        ...input,
        startsAt: input.startsAt ? new Date(input.startsAt) : undefined,
        endsAt: input.endsAt ? new Date(input.endsAt) : undefined,
      },
    })
  }

  static async updateStatus(id: string, status: EventStatus) {
    return prisma.event.update({
      where: { id },
      data: { status },
    })
  }

  static async delete(id: string) {
    return prisma.event.delete({ where: { id } })
  }

  static async getDashboardStats() {
    const [totalEvents, activeEvents, totalCheckins, recentCheckins] = await Promise.all([
      prisma.event.count(),
      prisma.event.count({ where: { status: 'ACTIVE' } }),
      prisma.checkin.count(),
      prisma.checkin.count({
        where: { checkedInAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
      }),
    ])
    return { totalEvents, activeEvents, totalCheckins, recentCheckins }
  }
}
