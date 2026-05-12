// src/app/admin/events/new/page.tsx
'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'
import { AdminLayout } from '@/components/admin/AdminLayout'
import { Button, Input } from '@/components/ui'

export default function NewEventPage() {
  const router = useRouter()
  const { authFetch } = useAuth()
  const [form, setForm] = useState({
    name: '', description: '', location: '',
    startsAt: new Date().toISOString().slice(0, 16), maxCapacity: '',
  })
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }))

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault(); setError(''); setIsLoading(true)
    try {
      const res = await authFetch('/api/events', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          startsAt: new Date(form.startsAt).toISOString(),
          maxCapacity: form.maxCapacity ? Number(form.maxCapacity) : undefined,
          description: form.description || undefined,
          location: form.location || undefined,
        }),
      })
      const data = await res.json()
      if (!data.success) throw new Error(data.error)
      router.push('/admin/dashboard')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao criar evento.')
    } finally { setIsLoading(false) }
  }

  return (
    <AdminLayout title="Novo Evento">
      <div className="max-w-2xl">
        <div className="glass rounded-2xl p-8">
          {error && <div className="mb-6 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">{error}</div>}
          <form onSubmit={handleSubmit} className="space-y-5">
            <Input label="Nome do Evento *" type="text" required value={form.name} onChange={set('name')} placeholder="Ex: Congresso de Tecnologia 2025" />
            <div>
              <label className="block text-sm text-gray-400 mb-1.5">Descrição</label>
              <textarea value={form.description} onChange={set('description')} rows={3}
                className="w-full px-4 py-2.5 rounded-lg bg-gray-900 border border-gray-700 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 transition-colors resize-none"
                placeholder="Descrição opcional..." />
            </div>
            <Input label="Local" type="text" value={form.location} onChange={set('location')} placeholder="Ex: Auditório Principal" />
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-400 mb-1.5">Início *</label>
                <input type="datetime-local" required value={form.startsAt} onChange={set('startsAt')}
                  className="w-full px-4 py-2.5 rounded-lg bg-gray-900 border border-gray-700 text-white focus:outline-none focus:border-indigo-500 transition-colors" />
              </div>
              <Input label="Capacidade Máxima" type="number" min="1" value={form.maxCapacity} onChange={set('maxCapacity')} placeholder="Sem limite" />
            </div>
            <div className="p-4 rounded-lg bg-indigo-500/5 border border-indigo-500/20 text-sm text-indigo-300">
              <strong>ℹ️</strong> O QR Code será gerado automaticamente com token que expira a cada 15 segundos, impedindo compartilhamento antecipado.
            </div>
            <div className="flex gap-3 pt-2">
              <Button type="submit" isLoading={isLoading} className="flex-1">Criar Evento</Button>
              <Button type="button" variant="secondary" onClick={() => router.push('/admin/dashboard')}>Cancelar</Button>
            </div>
          </form>
        </div>
      </div>
    </AdminLayout>
  )
}
