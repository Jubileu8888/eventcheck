// src/components/qr/QrDisplay.tsx
'use client'
import { useEffect, useState, useCallback } from 'react'

interface QrDisplayProps {
  eventId: string
  adminToken: string
  initialCount?: number
}

const TTL = Number(process.env.NEXT_PUBLIC_QR_TOKEN_TTL_SECONDS ?? 15)
const REFRESH_MS = Number(process.env.NEXT_PUBLIC_QR_REFRESH_INTERVAL_MS ?? 12000)

interface QrState {
  qrCodeDataUrl: string
  token: string
  expiresAt: string
  ttl: number
}

export function QrDisplay({ eventId, adminToken, initialCount = 0 }: QrDisplayProps) {
  const [qr, setQr] = useState<QrState | null>(null)
  const [countdown, setCountdown] = useState(TTL)
  const [count, setCount] = useState(initialCount)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (isRefreshing) return
    setIsRefreshing(true)
    try {
      const res = await fetch(`/api/qr/${eventId}`, {
        headers: { Authorization: `Bearer ${adminToken}` },
        cache: 'no-store',
      })
      const data = await res.json()
      if (data.success) {
        setQr(data.data)
        setCountdown(data.data.ttl)
        setError(null)
      } else {
        setError(data.error ?? 'Erro ao gerar QR')
      }
    } catch {
      setError('Erro de conexão')
    } finally {
      setIsRefreshing(false)
    }
  }, [eventId, adminToken, isRefreshing])

  // Initial load
  useEffect(() => { refresh() }, []) // eslint-disable-line

  // Auto-refresh
  useEffect(() => {
    const id = setInterval(refresh, REFRESH_MS)
    return () => clearInterval(id)
  }, [refresh])

  // Countdown
  useEffect(() => {
    const id = setInterval(() => setCountdown(p => Math.max(0, p - 1)), 1000)
    return () => clearInterval(id)
  }, [qr])

  // Poll count
  useEffect(() => {
    const id = setInterval(async () => {
      try {
        const res = await fetch(`/api/events/${eventId}`, {
          headers: { Authorization: `Bearer ${adminToken}` },
        })
        const data = await res.json()
        if (data.success) setCount(data.data._count.checkins)
      } catch {}
    }, 5000)
    return () => clearInterval(id)
  }, [eventId, adminToken])

  const progress = (countdown / TTL) * 100
  const isExpiring = countdown <= 4

  return (
    <div className="flex flex-col items-center gap-8 py-10">
      {/* QR Code */}
      <div className="bg-white p-5 rounded-3xl shadow-2xl relative">
        {qr ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={qr.qrCodeDataUrl}
            alt="QR Code"
            width={320}
            height={320}
            className={`block transition-opacity duration-300 ${isRefreshing ? 'opacity-40' : 'opacity-100'}`}
          />
        ) : (
          <div className="w-[320px] h-[320px] flex items-center justify-center">
            <div className="w-10 h-10 border-2 border-gray-300 border-t-gray-800 rounded-full animate-spin" />
          </div>
        )}

        {/* Refreshing overlay */}
        {isRefreshing && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          </div>
        )}
      </div>

      {/* Countdown */}
      <div className="w-80">
        <div className="flex justify-between text-sm mb-2">
          <span className="text-gray-400">Código expira em</span>
          <span className={`font-mono font-bold tabular-nums ${isExpiring ? 'text-red-400' : 'text-white'}`}>
            {countdown}s
          </span>
        </div>
        <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-1000 ease-linear ${isExpiring ? 'bg-red-500' : 'bg-indigo-500'}`}
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="text-center text-xs text-gray-600 mt-2">
          Atualiza a cada {Math.round(REFRESH_MS / 1000)}s
        </p>
      </div>

      {/* Count */}
      <div className="text-center glass rounded-2xl px-16 py-7">
        <div className="text-7xl font-bold text-white tabular-nums leading-none">
          {count.toLocaleString('pt-BR')}
        </div>
        <div className="text-gray-400 mt-2 text-lg">visitantes registrados</div>
      </div>

      {error && (
        <p className="text-red-400 text-sm">{error}</p>
      )}
    </div>
  )
}
