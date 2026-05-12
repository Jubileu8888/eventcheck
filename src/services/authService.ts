// src/services/authService.ts
import bcrypt from 'bcryptjs'
import prisma from '@/lib/db/prisma'
import { signToken } from '@/lib/auth/jwt'

export class AuthService {
  static async login(email: string, password: string) {
    const admin = await prisma.admin.findUnique({
      where: { email: email.toLowerCase() },
    })

    if (!admin || !admin.isActive) {
      return { success: false, error: 'Credenciais inválidas.' }
    }

    const isValid = await bcrypt.compare(password, admin.passwordHash)
    if (!isValid) {
      return { success: false, error: 'Credenciais inválidas.' }
    }

    await prisma.admin.update({
      where: { id: admin.id },
      data: { lastLoginAt: new Date() },
    })

    const token = await signToken({
      adminId: admin.id,
      email: admin.email,
      role: admin.role,
    })

    return {
      success: true,
      token,
      admin: {
        id: admin.id,
        email: admin.email,
        name: admin.name,
        role: admin.role,
      },
    }
  }

  static async changePassword(adminId: string, currentPassword: string, newPassword: string) {
    const admin = await prisma.admin.findUnique({ where: { id: adminId } })
    if (!admin) return { success: false, error: 'Admin não encontrado.' }

    const isValid = await bcrypt.compare(currentPassword, admin.passwordHash)
    if (!isValid) return { success: false, error: 'Senha atual incorreta.' }

    const passwordHash = await bcrypt.hash(newPassword, 12)
    await prisma.admin.update({ where: { id: adminId }, data: { passwordHash } })

    return { success: true }
  }
}
