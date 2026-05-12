// src/hooks/useSocket.ts
'use client'
import { useEffect, useRef, useState } from 'react'
import { io, Socket } from 'socket.io-client'

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL ?? 'http://localhost:3001'

let socketInstance: Socket | null = null

function getSocket(): Socket {
  if (!socketInstance || !socketInstance.connected) {
    socketInstance = io(SOCKET_URL, {
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    })
  }
  return socketInstance
}

export function useAdminSocket(eventId: string | null) {
  const [isConnected, setIsConnected] = useState(false)
  const [checkinCount, setCheckinCount] = useState<number | null>(null)
  const socketRef = useRef<Socket | null>(null)

  useEffect(() => {
    if (!eventId) return

    const socket = getSocket()
    socketRef.current = socket

    socket.on('connect', () => {
      setIsConnected(true)
      socket.emit('join:event', eventId)
    })

    socket.on('disconnect', () => setIsConnected(false))

    socket.on('checkin:new', (data: { eventId: string; totalCount: number }) => {
      if (data.eventId === eventId) {
        setCheckinCount(data.totalCount)
      }
    })

    if (socket.connected) {
      setIsConnected(true)
      socket.emit('join:event', eventId)
    }

    return () => {
      socket.off('connect')
      socket.off('disconnect')
      socket.off('checkin:new')
    }
  }, [eventId])

  return { isConnected, checkinCount, setCheckinCount }
}

export function useDisplaySocket(eventId: string | null) {
  const [isConnected, setIsConnected] = useState(false)
  const [qrData, setQrData] = useState<{
    token: string; qrCodeDataUrl: string; expiresAt: string
  } | null>(null)
  const [checkinCount, setCheckinCount] = useState<number | null>(null)

  useEffect(() => {
    if (!eventId) return

    const socket = getSocket()

    socket.on('connect', () => {
      setIsConnected(true)
      socket.emit('join:display', eventId)
    })

    socket.on('disconnect', () => setIsConnected(false))

    socket.on('qr:refresh', (data: { token: string; qrCodeDataUrl: string; expiresAt: string }) => {
      setQrData(data)
    })

    socket.on('checkin:count', (data: { totalCount: number }) => {
      setCheckinCount(data.totalCount)
    })

    if (socket.connected) {
      setIsConnected(true)
      socket.emit('join:display', eventId)
    }

    return () => {
      socket.off('connect')
      socket.off('disconnect')
      socket.off('qr:refresh')
      socket.off('checkin:count')
    }
  }, [eventId])

  return { isConnected, qrData, setQrData, checkinCount }
}
