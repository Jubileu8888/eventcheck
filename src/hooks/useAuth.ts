// src/hooks/useAuth.ts
'use client'
import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'

interface Admin {
  id: string
  email: string
  name: string
  role: string
}

const TOKEN_KEY = 'eventcheck_admin_token'
const ADMIN_KEY = 'eventcheck_admin_data'

export function useAuth() {
  const router = useRouter()
  const [token, setToken] = useState<string | null>(null)
  const [admin, setAdmin] = useState<Admin | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const savedToken = localStorage.getItem(TOKEN_KEY)
    const savedAdmin = localStorage.getItem(ADMIN_KEY)
    if (savedToken && savedAdmin) {
      setToken(savedToken)
      setAdmin(JSON.parse(savedAdmin))
    }
    setIsLoading(false)
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    const data = await res.json()
    if (!data.success) throw new Error(data.error)

    localStorage.setItem(TOKEN_KEY, data.data.token)
    localStorage.setItem(ADMIN_KEY, JSON.stringify(data.data.admin))
    setToken(data.data.token)
    setAdmin(data.data.admin)
    return data.data
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(ADMIN_KEY)
    setToken(null)
    setAdmin(null)
    router.push('/admin/login')
  }, [router])

  const authFetch = useCallback(
    (url: string, options: RequestInit = {}) => {
      return fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          ...options.headers,
        },
      })
    },
    [token]
  )

  return { token, admin, isLoading, login, logout, authFetch }
}
