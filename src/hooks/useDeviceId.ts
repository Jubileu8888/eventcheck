// src/hooks/useDeviceId.ts
'use client'
import { useEffect, useState } from 'react'
import { v4 as uuidv4 } from 'uuid'

const DEVICE_ID_KEY = 'eventcheck_device_id'

/**
 * Gera ou recupera um UUID persistente no localStorage.
 * Este ID é usado para identificar o dispositivo e evitar check-ins duplicados.
 * Não identifica o usuário — apenas o dispositivo/navegador.
 */
export function useDeviceId(): string | null {
  const [deviceId, setDeviceId] = useState<string | null>(null)

  useEffect(() => {
    try {
      let id = localStorage.getItem(DEVICE_ID_KEY)
      if (!id) {
        id = uuidv4()
        localStorage.setItem(DEVICE_ID_KEY, id)
      }
      setDeviceId(id)
    } catch {
      // localStorage pode estar bloqueado (modo privado no Safari, etc.)
      setDeviceId(uuidv4())
    }
  }, [])

  return deviceId
}
