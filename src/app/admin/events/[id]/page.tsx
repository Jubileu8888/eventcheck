// src/app/admin/events/[id]/page.tsx
'use client'
import { useEffect, useState, useCallback } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'
import { useAdminSocket } from '@/hooks/useSocket'
import { AdminLayout } from '@/components/admin/AdminLayout'
import { RealtimeCounter } from '@/components/dashboard/RealtimeCounter'
import { Badge, Button } from '@/components/ui'
import {
  AreaChart, Area, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid,
} from 'recharts'

interface Event {
  id: string; name: string; status: string; location: string | null
  description: string | null; startsAt: string; endsAt: string | null
  maxCapacity: number | null; slug: string; _count: { checkins: number }
}
interface Analytics {
  totalCheckins: number
  checkinsOverTime: Array<{ hour: string; count: number }>
  uniqueIPs: number
}
interface Checkin {
  id: string; deviceId: string; ipAddress: string; checkedInAt: string
}
interface DeviceLog {
  id: string; deviceId: string; ipAddress: string; action: string; createdAt: string
}
type Tab = 'overview' | 'checkins' | 'logs'

const STATUS_CONFIG = {
  ACTIVE: { label: 'Ativo', variant: 'green' as const, next: ['PAUSED', 'ENDED'] },
  DRAFT: { label: 'Rascunho', variant: 'gray' as const, next: ['ACTIVE'] },
  PAUSED: { label: 'Pausado', variant: 'yellow' as const, next: ['ACTIVE', 'ENDED'] },
  ENDED: { label: 'Encerrado', variant: 'red' as const, next: [] },
}
const STATUS_ACTIONS: Record<string, { label: string; variant: 'primary' | 'secondary' | 'danger' }> = {
  ACTIVE: { label: '▶ Ativar', variant: 'primary' },
  PAUSED: { label: '⏸ Pausar', variant: 'secondary' },
  ENDED: { label: '⏹ Encerrar', variant: 'danger' },
}
const ACTION_COLORS: Record<string, string> = {
  CHECKIN_SUCCESS: 'text-green-400', CHECKIN_DUPLICATE: 'text-yellow-400',
  TOKEN_EXPIRED: 'text-orange-400', TOKEN_INVALID: 'text-red-400',
  RATE_LIMITED: 'text-red-400', CHECKIN_BLOCKED: 'text-red-400', SCAN_ATTEMPT: 'text-blue-400',
}

export default function EventManagePage() {
  const params = useParams()
  const id = params.id as string
  const { authFetch } = useAuth()
  const { checkinCount, isConnected, setCheckinCount } = useAdminSocket(id)
  const [event, setEvent] = useState<Event | null>(null)
  const [analytics, setAnalytics] = useState<Analytics | null>(null)
  const [checkins, setCheckins] = useState<Checkin[]>([])
  const [logs, setLogs] = useState<DeviceLog[]>([])
  const [tab, setTab] = useState<Tab>('overview')
  const [loading, setLoading] = useState(true)
  const [tabLoading, setTabLoading] = useState(false)
  const [statusUpdating, setStatusUpdating] = useState(false)
  const [confirmEnd, setConfirmEnd] = useState(false)
  const totalCount = checkinCount ?? event?._count.checkins ?? 0

  useEffect(() => {
    Promise.all([
      authFetch(`/api/events/${id}`).then(r => r.json()),
      authFetch(`/api/admin/events/${id}/analytics`).then(r => r.json()),
    ]).then(([eRes, aRes]) => {
      if (eRes.success) { setEvent(eRes.data); setCheckinCount(eRes.data._count.checkins) }
      if (aRes.success) setAnalytics(aRes.data)
    }).finally(() => setLoading(false))
  }, [id, authFetch, setCheckinCount])

  const loadTabData = useCallback(async (t: Tab) => {
    if (t === 'overview') return
    setTabLoading(true)
    if (t === 'checkins') {
      const res = await authFetch(`/api/admin/events/${id}/checkins?limit=100`).then(r => r.json())
      if (res.success) setCheckins(res.data.checkins)
    } else if (t === 'logs') {
      const res = await authFetch(`/api/admin/events/${id}/logs?limit=150`).then(r => r.json())
      if (res.success) setLogs(res.data)
    }
    setTabLoading(false)
  }, [id, authFetch])

  const updateStatus = async (status: string) => {
    if (status === 'ENDED' && !confirmEnd) { setConfirmEnd(true); return }
    setStatusUpdating(true); setConfirmEnd(false)
    const res = await authFetch(`/api/events/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) })
    const data = await res.json()
    if (data.success) setEvent(data.data)
    setStatusUpdating(false)
  }

  const exportCsv = async () => {
    const res = await authFetch(`/api/admin/events/${id}/export`)
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a'); a.href = url
    a.download = `checkins-${event?.name ?? id}.csv`; a.click()
    URL.revokeObjectURL(url)
  }

  if (loading) return (
    <AdminLayout><div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
    </div></AdminLayout>
  )
  if (!event) return (
    <AdminLayout><div className="text-center py-16 text-gray-400">
      Evento não encontrado. <Link href="/admin/dashboard" className="text-indigo-400 hover:underline">Voltar</Link>
    </div></AdminLayout>
  )

  const statusCfg = STATUS_CONFIG[event.status as keyof typeof STATUS_CONFIG] ?? STATUS_CONFIG.DRAFT

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <Link href="/admin/dashboard" className="text-gray-500 hover:text-gray-300 text-sm">← Dashboard</Link>
            <h1 className="text-2xl font-bold text-white mt-1 truncate">{event.name}</h1>
            <div className="flex items-center gap-3 mt-1.5 flex-wrap">
              <Badge variant={statusCfg.variant}>{statusCfg.label}</Badge>
              {event.location && <span className="text-gray-400 text-sm">📍 {event.location}</span>}
              <div className="flex items-center gap-1.5">
                <div className={`w-1.5 h-1.5 rounded-full ${isConnected ? 'bg-green-400 animate-pulse' : 'bg-gray-600'}`} />
                <span className="text-xs text-gray-500">{isConnected ? 'Realtime ativo' : 'Conectando...'}</span>
              </div>
            </div>
          </div>
          <div className="flex gap-2 flex-shrink-0">
            {event.status === 'ACTIVE' && (
              <Link href={`/display/${id}`} target="_blank" className="px-3 py-2 rounded-lg bg-indigo-600/20 text-indigo-400 text-sm hover:bg-indigo-600/30 transition-colors">
                📺 Display
              </Link>
            )}
            <Button variant="secondary" size="sm" onClick={exportCsv}>⬇ CSV</Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="glass rounded-xl p-5 col-span-2 lg:col-span-1">
            <RealtimeCounter value={totalCount} label="check-ins" isConnected={isConnected} />
          </div>
          {[
            { label: 'IPs únicos', value: analytics?.uniqueIPs ?? 0, icon: '🌐' },
            { label: 'Capacidade máx.', value: event.maxCapacity ?? '∞', icon: '👥' },
            { label: 'Início', value: new Date(event.startsAt).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }), icon: '📅' },
          ].map(s => (
            <div key={s.label} className="glass rounded-xl p-5">
              <div className="text-xl mb-2">{s.icon}</div>
              <div className="text-2xl font-bold text-white">{s.value}</div>
              <div className="text-xs text-gray-400 mt-1">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-800">
          <div className="flex gap-1">
            {(['overview', 'checkins', 'logs'] as Tab[]).map(t => (
              <button key={t} onClick={() => { setTab(t); loadTabData(t) }}
                className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px ${
                  tab === t ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-gray-400 hover:text-white'
                }`}
              >
                {{ overview: '📊 Visão Geral', checkins: '✅ Check-ins', logs: '📋 Logs' }[t]}
              </button>
            ))}
          </div>
        </div>

        {/* Overview tab */}
        {tab === 'overview' && (
          <div className="space-y-6">
            {analytics && analytics.checkinsOverTime.length > 0 ? (
              <div className="glass rounded-xl p-6">
                <h3 className="text-sm font-medium text-gray-400 mb-5">Check-ins ao longo do tempo</h3>
                <ResponsiveContainer width="100%" height={220}>
                  <AreaChart data={analytics.checkinsOverTime} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="cg" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                    <XAxis dataKey="hour" tick={{ fill: '#6b7280', fontSize: 11 }} tickLine={false} axisLine={false} />
                    <YAxis tick={{ fill: '#6b7280', fontSize: 11 }} tickLine={false} axisLine={false} allowDecimals={false} />
                    <Tooltip contentStyle={{ background: '#111827', border: '1px solid #374151', borderRadius: '10px', color: '#f9fafb', fontSize: 13 }} labelStyle={{ color: '#9ca3af', marginBottom: 4 }} cursor={{ stroke: '#374151' }} />
                    <Area type="monotone" dataKey="count" name="Check-ins" stroke="#6366f1" strokeWidth={2.5} fill="url(#cg)" dot={false} activeDot={{ r: 5, fill: '#6366f1' }} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="glass rounded-xl p-8 text-center text-gray-500 text-sm">
                O gráfico aparecerá quando houver check-ins registrados.
              </div>
            )}

            <div className="glass rounded-xl p-6">
              <h3 className="text-sm font-medium text-gray-400 mb-4">Gerenciar Status</h3>
              <div className="flex flex-wrap gap-2">
                {statusCfg.next.map(s => (
                  <Button key={s} variant={STATUS_ACTIONS[s]?.variant ?? 'secondary'} size="sm" isLoading={statusUpdating} onClick={() => updateStatus(s)}>
                    {STATUS_ACTIONS[s]?.label ?? s}
                  </Button>
                ))}
              </div>
              {confirmEnd && (
                <div className="mt-4 p-4 rounded-lg bg-red-500/10 border border-red-500/20">
                  <p className="text-red-400 text-sm mb-3">⚠️ Confirmar encerramento? O evento não aceitará mais check-ins.</p>
                  <div className="flex gap-2">
                    <Button variant="danger" size="sm" onClick={() => updateStatus('ENDED')}>Sim, encerrar</Button>
                    <Button variant="ghost" size="sm" onClick={() => setConfirmEnd(false)}>Cancelar</Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Checkins tab */}
        {tab === 'checkins' && (
          <div className="glass rounded-xl overflow-hidden">
            {tabLoading ? (
              <div className="flex items-center justify-center py-16">
                <div className="w-7 h-7 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : checkins.length === 0 ? (
              <div className="p-10 text-center text-gray-500 text-sm">Nenhum check-in registrado ainda.</div>
            ) : (
              <>
                <div className="px-5 py-3 border-b border-gray-800 flex items-center justify-between">
                  <span className="text-xs text-gray-400">{checkins.length} registros</span>
                  <Button variant="ghost" size="sm" onClick={exportCsv}>⬇ Exportar CSV</Button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead><tr className="border-b border-gray-800">
                      {['Device ID', 'IP', 'Registrado em'].map(h => (
                        <th key={h} className="text-left px-5 py-3 text-xs text-gray-500 font-medium uppercase tracking-wider">{h}</th>
                      ))}
                    </tr></thead>
                    <tbody>
                      {checkins.map((c, i) => (
                        <tr key={c.id} className={`hover:bg-gray-800/30 ${i < checkins.length - 1 ? 'border-b border-gray-800/50' : ''}`}>
                          <td className="px-5 py-3 font-mono text-xs text-gray-400">{c.deviceId.slice(0, 8)}…</td>
                          <td className="px-5 py-3 text-gray-300">{c.ipAddress}</td>
                          <td className="px-5 py-3 text-gray-400">{new Date(c.checkedInAt).toLocaleString('pt-BR')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}

        {/* Logs tab */}
        {tab === 'logs' && (
          <div className="glass rounded-xl overflow-hidden">
            {tabLoading ? (
              <div className="flex items-center justify-center py-16">
                <div className="w-7 h-7 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : logs.length === 0 ? (
              <div className="p-10 text-center text-gray-500 text-sm">Nenhum log de atividade registrado.</div>
            ) : (
              <>
                <div className="px-5 py-3 border-b border-gray-800">
                  <span className="text-xs text-gray-400">{logs.length} entradas de audit log</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead><tr className="border-b border-gray-800">
                      {['Ação', 'Device ID', 'IP', 'Data/Hora'].map(h => (
                        <th key={h} className="text-left px-5 py-3 text-xs text-gray-500 font-medium uppercase tracking-wider">{h}</th>
                      ))}
                    </tr></thead>
                    <tbody>
                      {logs.map((log, i) => (
                        <tr key={log.id} className={`hover:bg-gray-800/30 ${i < logs.length - 1 ? 'border-b border-gray-800/50' : ''}`}>
                          <td className="px-5 py-3">
                            <span className={`text-xs font-mono font-medium ${ACTION_COLORS[log.action] ?? 'text-gray-400'}`}>{log.action}</span>
                          </td>
                          <td className="px-5 py-3 font-mono text-xs text-gray-500">{log.deviceId.slice(0, 8)}…</td>
                          <td className="px-5 py-3 text-gray-400">{log.ipAddress}</td>
                          <td className="px-5 py-3 text-gray-500 text-xs">{new Date(log.createdAt).toLocaleString('pt-BR')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
