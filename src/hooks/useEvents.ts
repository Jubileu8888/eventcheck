// src/hooks/useEvents.ts
'use client'
import { useState, useEffect, useCallback } from 'react'
import { useAuth } from './useAuth'

interface Event {
  id: string
  name: string
  status: string
  location: string | null
  startsAt: string
  endsAt: string | null
  maxCapacity: number | null
  slug: string
  _count: { checkins: number }
}

export function useEvents() {
  const { authFetch } = useAuth()
  const [events, setEvents] = useState<Event[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchEvents = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const res = await authFetch('/api/events')
      const data = await res.json()
      if (data.success) setEvents(data.data)
      else setError(data.error ?? 'Erro ao carregar eventos.')
    } catch {
      setError('Erro de conexão.')
    } finally {
      setIsLoading(false)
    }
  }, [authFetch])

  useEffect(() => { fetchEvents() }, [fetchEvents])

  const updateEventInList = useCallback((updated: Event) => {
    setEvents(prev => prev.map(e => e.id === updated.id ? { ...e, ...updated } : e))
  }, [])

  const removeEventFromList = useCallback((id: string) => {
    setEvents(prev => prev.filter(e => e.id !== id))
  }, [])

  return { events, isLoading, error, refetch: fetchEvents, updateEventInList, removeEventFromList }
}
