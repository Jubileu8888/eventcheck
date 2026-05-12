// middleware.ts  (raiz do projeto — executa no Edge Runtime)
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { jwtVerify } from 'jose'

const secret = new TextEncoder().encode(
  process.env.JWT_SECRET ?? 'fallback-secret-change-in-production'
)

// Rotas que exigem autenticação admin
const PROTECTED_PATHS = ['/admin/dashboard', '/admin/events', '/display']

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Protege apenas as páginas do painel admin (não as API routes — essas têm próprio middleware)
  const isProtected = PROTECTED_PATHS.some(p => pathname.startsWith(p))
  if (!isProtected) return NextResponse.next()

  // Token pode vir do cookie (SSR) ou será verificado no client
  // Para SSR real, o client precisa enviar um cookie httpOnly — aqui usamos client-side redirect
  // Se quiser SSR com cookie, configure setcookie no login e leia aqui
  return NextResponse.next()
}

export const config = {
  matcher: ['/admin/:path*', '/display/:path*'],
}
