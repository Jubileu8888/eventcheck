// src/app/display/[eventId]/page.tsx
'use client'
import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { QrDisplay } from '@/components/qr/QrDisplay'

export default function DisplayPage() {
  const params = useParams()
  const eventId = params.eventId as string
  const [adminToken, setAdminToken] = useState<string | null>(null)
  const [eventName, setEventName] = useState('')
  const [eventLocation, setEventLocation] = useState('')
  const [initialCount, setInitialCount] = useState(0)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const token = localStorage.getItem('eventcheck_admin_token')
    if (!token) { setError('Faça login no painel admin e abra esta página novamente.'); return }
    setAdminToken(token)
    fetch(`/api/events/${eventId}`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json())
      .then(data => {
        if (!data.success) { setError(data.error ?? 'Evento não encontrado.'); return }
        setEventName(data.data.name)
        setEventLocation(data.data.location ?? '')
        setInitialCount(data.data._count.checkins)
        setReady(true)
      })
      .catch(() => setError('Erro ao carregar evento.'))
  }, [eventId])

  if (error) return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-6">
      <div className="glass rounded-2xl p-8 max-w-sm text-center">
        <div className="text-4xl mb-4">⚠️</div>
        <p className="text-gray-300">{error}</p>
        <a href="/admin/login" className="mt-4 inline-block text-indigo-400 hover:underline text-sm">Ir para o login</a>
      </div>
    </div>
  )

  if (!ready || !adminToken) return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center">
      <div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
    </div>
  )

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col items-center justify-center p-8">
      <div className="text-center mb-6">
        <h1 className="text-4xl lg:text-5xl font-bold text-white">{eventName}</h1>
        {eventLocation && <p className="text-gray-400 text-lg mt-2">📍 {eventLocation}</p>}
      </div>
      <QrDisplay eventId={eventId} adminToken={adminToken} initialCount={initialCount} />
      <p className="mt-6 text-gray-600 text-sm text-center max-w-xs">
        Aponte a câmera do celular para o QR Code acima para registrar sua presença
      </p>
    </div>
  )
}
