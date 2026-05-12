// src/components/dashboard/RealtimeCounter.tsx
'use client'
import { useEffect, useRef, useState } from 'react'

interface RealtimeCounterProps {
  value: number
  label?: string
  isConnected?: boolean
}

/**
 * Contador animado que faz transição suave entre valores.
 * Exibe um pulso verde quando recebe novo check-in.
 */
export function RealtimeCounter({ value, label = 'visitantes', isConnected = false }: RealtimeCounterProps) {
  const [displayValue, setDisplayValue] = useState(value)
  const [isPulsing, setIsPulsing] = useState(false)
  const prevValue = useRef(value)

  useEffect(() => {
    if (value !== prevValue.current) {
      setIsPulsing(true)
      setTimeout(() => setIsPulsing(false), 800)

      // Animação de contagem
      const start = prevValue.current
      const end = value
      const duration = 500
      const startTime = performance.now()

      function animate(currentTime: number) {
        const elapsed = currentTime - startTime
        const progress = Math.min(elapsed / duration, 1)
        // easeOutExpo
        const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress)
        setDisplayValue(Math.round(start + (end - start) * eased))
        if (progress < 1) requestAnimationFrame(animate)
      }

      requestAnimationFrame(animate)
      prevValue.current = value
    }
  }, [value])

  return (
    <div className="relative">
      {/* Pulse ring when new checkin */}
      {isPulsing && (
        <div className="absolute inset-0 rounded-xl bg-green-500/10 animate-ping" />
      )}
      <div className={`relative transition-all duration-300 ${isPulsing ? 'scale-105' : 'scale-100'}`}>
        <div className="text-5xl font-bold text-white tabular-nums">
          {displayValue.toLocaleString('pt-BR')}
        </div>
        <div className="flex items-center gap-2 mt-1">
          <span className="text-gray-400 text-sm">{label}</span>
          {isConnected && (
            <span className="flex items-center gap-1 text-xs text-green-400">
              <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
              ao vivo
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
