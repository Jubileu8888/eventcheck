// prisma/seed.ts
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { v4 as uuidv4 } from 'uuid'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding database...')

  // Create super admin
  const passwordHash = await bcrypt.hash('admin123', 12)
  
  const admin = await prisma.admin.upsert({
    where: { email: 'admin@eventcheck.com' },
    update: {},
    create: {
      id: uuidv4(),
      email: 'admin@eventcheck.com',
      passwordHash,
      name: 'Super Admin',
      role: 'SUPER_ADMIN',
    },
  })

  console.log('✅ Admin criado:', admin.email)

  // Create sample event
  const event = await prisma.event.upsert({
    where: { slug: 'evento-demonstracao' },
    update: {},
    create: {
      id: uuidv4(),
      name: 'Evento Demonstração',
      description: 'Evento de exemplo para testes do sistema',
      location: 'Auditório Principal',
      startsAt: new Date(),
      status: 'ACTIVE',
      slug: 'evento-demonstracao',
      createdBy: admin.id,
    },
  })

  console.log('✅ Evento criado:', event.name)
  console.log('🎉 Seed concluído!')
}

main()
  .catch((e) => {
    console.error('❌ Erro no seed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
