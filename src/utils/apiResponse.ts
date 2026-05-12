// src/utils/apiResponse.ts
import { NextResponse } from 'next/server'

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ success: true, data }, { status })
}

export function created<T>(data: T) {
  return ok(data, 201)
}

export function noContent() {
  return new NextResponse(null, { status: 204 })
}

export function badRequest(error: string) {
  return NextResponse.json({ success: false, error }, { status: 400 })
}

export function unauthorized(error = 'Não autorizado.') {
  return NextResponse.json({ success: false, error }, { status: 401 })
}

export function forbidden(error = 'Acesso negado.') {
  return NextResponse.json({ success: false, error }, { status: 403 })
}

export function notFound(error = 'Recurso não encontrado.') {
  return NextResponse.json({ success: false, error }, { status: 404 })
}

export function conflict(error: string) {
  return NextResponse.json({ success: false, error }, { status: 409 })
}

export function tooManyRequests(error = 'Muitas requisições. Tente novamente em breve.') {
  return NextResponse.json({ success: false, error }, { status: 429 })
}

export function serverError(error = 'Erro interno do servidor.') {
  return NextResponse.json({ success: false, error }, { status: 500 })
}
