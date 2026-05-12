// src/app/admin/dashboard/page.tsx
'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'
import { useAdminSocket } from '@/hooks/useSocket'
import { AdminLayout } from '@/components/admin/AdminLayout'
import { RealtimeCounter } from '@/components/dashboard/RealtimeCounter'
import { Badge } from '@/components/ui'

interface Stats {
  totalEvents: number
  activeEvents: number
  totalCheckins: number
  recentCheckins: number
}

interface Event {
  id: string
  name: string
  status: string
  location: string | null
  startsAt: string
  _count: { checkins: number }
}

export default function DashboardPage() {
  const router = useRouter()
  const { admin, authFetch, logout, isLoading } = useAuth()
  const [stats, setStats] = useState<Stats | null>(null)
  const [events, setEvents] = useState<Event[]>([])
  const [fetching, setFetching] = useState(true)

  useEffect(() => {
    if (!isLoading && !admin) {
      router.push('/admin/login')
    }
  }, [admin, isLoading, router])

  useEffect(() => {
    if (!admin) return
    Promise.all([
      authFetch('/api/admin/stats').then(r => r.json()),
      authFetch('/api/events').then(r => r.json()),
    ]).then(([statsRes, eventsRes]) => {
      if (statsRes.success) setStats(statsRes.data)
      if (eventsRes.success) setEvents(eventsRes.data)
    }).finally(() => setFetching(false))
  }, [admin, authFetch])

  if (isLoading || fetching) {
    return <div className="min-h-screen bg-gray-950 flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
    </div>
  }

  if (!admin) return null

  const activeEvents = events.filter(e => e.status === 'ACTIVE')

  return (
    <div className="min-h-screen bg-gray-950">
      {/* Header */}
      <header className="border-b border-gray-800 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
              <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            </div>
            <span className="text-white font-semibold">EventCheck</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-gray-400 text-sm">{admin.name}</span>
            <button onClick={logout} className="text-gray-400 hover:text-white text-sm transition-colors">
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white">Dashboard</h1>
            <p className="text-gray-400 text-sm mt-1">Visão geral do sistema</p>
          </div>
          <Link
            href="/admin/events/new"
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-colors"
          >
            + Novo Evento
          </Link>
        </div>

        {/* Stats cards */}
        {stats && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <StatCard label="Total de Eventos" value={stats.totalEvents} icon="📅" />
            <StatCard label="Eventos Ativos" value={stats.activeEvents} icon="🟢" accent />
            <StatCard label="Total Check-ins" value={stats.totalCheckins} icon="✅" />
            <StatCard label="Check-ins (24h)" value={stats.recentCheckins} icon="🔥" />
          </div>
        )}

        {/* Active events with realtime */}
        {activeEvents.length > 0 && (
          <div className="mb-8">
            <h2 className="text-lg font-semibold text-white mb-4">Eventos ao Vivo</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {activeEvents.map(event => (
                <LiveEventCard key={event.id} event={event} authFetch={authFetch} />
              ))}
            </div>
          </div>
        )}

        {/* All events */}
        <div>
          <h2 className="text-lg font-semibold text-white mb-4">Todos os Eventos</h2>
          {events.length === 0 ? (
            <div className="glass rounded-xl p-8 text-center text-gray-400">
              Nenhum evento criado. <Link href="/admin/events/new" className="text-indigo-400 hover:underline">Criar primeiro evento</Link>
            </div>
          ) : (
            <div className="glass rounded-xl overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-800">
                    <th className="text-left px-4 py-3 text-xs text-gray-400 font-medium uppercase tracking-wider">Evento</th>
                    <th className="text-left px-4 py-3 text-xs text-gray-400 font-medium uppercase tracking-wider">Status</th>
                    <th className="text-left px-4 py-3 text-xs text-gray-400 font-medium uppercase tracking-wider">Check-ins</th>
                    <th className="text-left px-4 py-3 text-xs text-gray-400 font-medium uppercase tracking-wider">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {events.map((event, i) => (
                    <tr key={event.id} className={i < events.length - 1 ? 'border-b border-gray-800/50' : ''}>
                      <td className="px-4 py-3">
                        <p className="text-white text-sm font-medium">{event.name}</p>
                        {event.location && <p className="text-gray-500 text-xs mt-0.5">{event.location}</p>}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={event.status} />
                      </td>
                      <td className="px-4 py-3 text-white font-mono">{event._count.checkins}</td>
                      <td className="px-4 py-3">
                        <div className="flex gap-2">
                          <Link href={`/admin/events/${event.id}`} className="text-xs text-indigo-400 hover:text-indigo-300">
                            Gerenciar
                          </Link>
                          <Link href={`/display/${event.id}`} className="text-xs text-gray-400 hover:text-white" target="_blank">
                            Display
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

function StatCard({ label, value, icon, accent }: { label: string; value: number; icon: string; accent?: boolean }) {
  return (
    <div className={`glass rounded-xl p-4 ${accent ? 'border-indigo-500/30' : ''}`}>
      <div className="text-2xl mb-1">{icon}</div>
      <div className="text-2xl font-bold text-white">{value.toLocaleString('pt-BR')}</div>
      <div className="text-xs text-gray-400 mt-1">{label}</div>
    </div>
  )
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; className: string }> = {
    ACTIVE: { label: 'Ativo', className: 'bg-green-500/10 text-green-400 border border-green-500/20' },
    DRAFT: { label: 'Rascunho', className: 'bg-gray-500/10 text-gray-400 border border-gray-500/20' },
    PAUSED: { label: 'Pausado', className: 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20' },
    ENDED: { label: 'Encerrado', className: 'bg-red-500/10 text-red-400 border border-red-500/20' },
  }
  const s = map[status] ?? map.DRAFT
  return <span className={`text-xs px-2 py-1 rounded-full ${s.className}`}>{s.label}</span>
}

function LiveEventCard({ event, authFetch }: { event: Event; authFetch: ReturnType<typeof useAuth>['authFetch'] }) {
  const { checkinCount, isConnected } = useAdminSocket(event.id)
  const count = checkinCount ?? event._count.checkins

  return (
    <div className="glass rounded-xl p-5 border border-indigo-500/20">
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="text-white font-semibold">{event.name}</h3>
          {event.location && <p className="text-gray-400 text-xs mt-0.5">{event.location}</p>}
        </div>
        <div className="flex items-center gap-1.5">
          <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-400 animate-pulse' : 'bg-gray-500'}`} />
          <span className="text-xs text-gray-400">{isConnected ? 'Ao vivo' : 'Conectando...'}</span>
        </div>
      </div>
      <div className="flex items-end gap-2">
        <span className="text-4xl font-bold text-white tabular-nums">{count.toLocaleString('pt-BR')}</span>
        <span className="text-gray-400 text-sm mb-1">visitantes</span>
      </div>
      <div className="flex gap-2 mt-4">
        <Link href={`/display/${event.id}`} target="_blank"
          className="flex-1 text-center py-1.5 rounded-lg bg-indigo-600/20 text-indigo-400 text-xs hover:bg-indigo-600/30 transition-colors">
          Abrir Display
        </Link>
        <Link href={`/admin/events/${event.id}`}
          className="flex-1 text-center py-1.5 rounded-lg bg-gray-800 text-gray-300 text-xs hover:bg-gray-700 transition-colors">
          Gerenciar
        </Link>
      </div>
    </div>
  )
}
