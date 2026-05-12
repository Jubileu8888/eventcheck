// src/app/scan/[eventId]/page.tsx
'use client'
import { useEffect, useState } from 'react'
import { useParams, useSearchParams } from 'next/navigation'
import { useDeviceId } from '@/hooks/useDeviceId'

type ScanState = 'loading' | 'success' | 'already' | 'expired' | 'error' | 'inactive'

export default function ScanPage() {
  const params = useParams()
  const searchParams = useSearchParams()
  const eventId = params.eventId as string
  const token = searchParams.get('token') ?? ''

  const deviceId = useDeviceId()
  const [state, setScanState] = useState<ScanState>('loading')
  const [message, setMessage] = useState('')
  const [eventName, setEventName] = useState('')

  useEffect(() => {
    if (!deviceId || !token || !eventId) return

    async function doCheckin() {
      try {
        const res = await fetch('/api/checkin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ eventId, deviceId, token }),
        })
        const data = await res.json()

        if (data.success) {
          setMessage(data.message)
          setScanState('success')
        } else if (data.alreadyCheckedIn) {
          setMessage(data.message)
          setScanState('already')
        } else if (res.status === 409) {
          setMessage(data.message)
          setScanState('already')
        } else if (data.message?.includes('expirado') || data.message?.includes('QR Code')) {
          setScanState('expired')
          setMessage(data.message)
        } else if (data.message?.includes('encerrado') || data.message?.includes('ativo')) {
          setScanState('inactive')
          setMessage(data.message)
        } else {
          setScanState('error')
          setMessage(data.message ?? data.error ?? 'Erro inesperado.')
        }
      } catch {
        setScanState('error')
        setMessage('Erro de conexão. Verifique sua internet.')
      }
    }

    // Pequeno delay para garantir que o deviceId foi gerado
    const timeout = setTimeout(doCheckin, 200)
    return () => clearTimeout(timeout)
  }, [deviceId, token, eventId])

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
      <div className="w-full max-w-sm text-center">
        {state === 'loading' && <LoadingState />}
        {state === 'success' && <SuccessState message={message} />}
        {state === 'already' && <AlreadyState message={message} />}
        {state === 'expired' && <ExpiredState message={message} />}
        {state === 'inactive' && <InactiveState message={message} />}
        {state === 'error' && <ErrorState message={message} />}
      </div>
    </div>
  )
}

function LoadingState() {
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="w-16 h-16 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      <p className="text-gray-400">Registrando presença...</p>
    </div>
  )
}

function SuccessState({ message }: { message: string }) {
  return (
    <div className="glass rounded-2xl p-8 flex flex-col items-center gap-4">
      <div className="w-20 h-20 rounded-full bg-green-500/10 border border-green-500/30 flex items-center justify-center">
        <svg className="w-10 h-10 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
        </svg>
      </div>
      <h2 className="text-2xl font-bold text-white">Presença Registrada!</h2>
      <p className="text-gray-400 text-center">{message}</p>
      <div className="w-full h-1 bg-gradient-to-r from-green-500 to-emerald-400 rounded-full mt-2" />
    </div>
  )
}

function AlreadyState({ message }: { message: string }) {
  return (
    <div className="glass rounded-2xl p-8 flex flex-col items-center gap-4">
      <div className="w-20 h-20 rounded-full bg-blue-500/10 border border-blue-500/30 flex items-center justify-center">
        <svg className="w-10 h-10 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      </div>
      <h2 className="text-2xl font-bold text-white">Já Registrado!</h2>
      <p className="text-gray-400 text-center">{message}</p>
      <p className="text-gray-500 text-sm">Sua presença já foi contabilizada anteriormente.</p>
    </div>
  )
}

function ExpiredState({ message }: { message: string }) {
  return (
    <div className="glass rounded-2xl p-8 flex flex-col items-center gap-4">
      <div className="w-20 h-20 rounded-full bg-yellow-500/10 border border-yellow-500/30 flex items-center justify-center">
        <svg className="w-10 h-10 text-yellow-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      </div>
      <h2 className="text-2xl font-bold text-white">QR Code Expirado</h2>
      <p className="text-gray-400 text-center">{message}</p>
      <p className="text-gray-500 text-sm">Escaneie o novo código exibido na tela.</p>
    </div>
  )
}

function InactiveState({ message }: { message: string }) {
  return (
    <div className="glass rounded-2xl p-8 flex flex-col items-center gap-4">
      <div className="w-20 h-20 rounded-full bg-gray-500/10 border border-gray-500/30 flex items-center justify-center">
        <svg className="w-10 h-10 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
        </svg>
      </div>
      <h2 className="text-2xl font-bold text-white">Evento Indisponível</h2>
      <p className="text-gray-400 text-center">{message}</p>
    </div>
  )
}

function ErrorState({ message }: { message: string }) {
  return (
    <div className="glass rounded-2xl p-8 flex flex-col items-center gap-4">
      <div className="w-20 h-20 rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center">
        <svg className="w-10 h-10 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
      </div>
      <h2 className="text-2xl font-bold text-white">Algo deu errado</h2>
      <p className="text-gray-400 text-center">{message}</p>
      <button onClick={() => window.location.reload()} className="text-indigo-400 text-sm hover:underline">
        Tentar novamente
      </button>
    </div>
  )
}
