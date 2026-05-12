// socket-server/index.ts
// Servidor Socket.IO standalone — rode com: npx tsx socket-server/index.ts
import { createServer } from 'http'
import { Server as SocketServer } from 'socket.io'
import express from 'express'

const app = express()
app.use(express.json())

const httpServer = createServer(app)

const CORS_ORIGIN = process.env.SOCKET_CORS_ORIGIN ?? 'http://localhost:3000'
const PORT = Number(process.env.SOCKET_PORT ?? 3001)
const INTERNAL_SECRET = process.env.JWT_SECRET ?? ''

const io = new SocketServer(httpServer, {
  cors: {
    origin: CORS_ORIGIN,
    methods: ['GET', 'POST'],
    credentials: true,
  },
})

// ── Rooms: cada evento tem sua própria sala ────────────────────────────────
// Admins se juntam à sala `admin:${eventId}` para receber updates em tempo real.
// A tela de exibição (QR display) se junta à sala `display:${eventId}`.

io.on('connection', (socket) => {
  console.log(`[Socket] Client connected: ${socket.id}`)

  socket.on('join:event', (eventId: string) => {
    socket.join(`admin:${eventId}`)
    console.log(`[Socket] ${socket.id} joined admin:${eventId}`)
  })

  socket.on('join:display', (eventId: string) => {
    socket.join(`display:${eventId}`)
    console.log(`[Socket] ${socket.id} joined display:${eventId}`)
  })

  socket.on('disconnect', () => {
    console.log(`[Socket] Client disconnected: ${socket.id}`)
  })
})

// ── Endpoint interno chamado pelo Next.js API após check-in bem-sucedido ──
app.post('/internal/checkin', (req, res) => {
  const secret = req.headers['x-internal-secret']
  if (secret !== INTERNAL_SECRET) {
    return res.status(403).json({ error: 'Forbidden' })
  }

  const { eventId, totalCount } = req.body as { eventId: string; totalCount: number }

  // Emite para admins do evento
  io.to(`admin:${eventId}`).emit('checkin:new', {
    eventId,
    totalCount,
    timestamp: new Date().toISOString(),
  })

  // Emite para a tela de display (opcional — mostra contador na tela)
  io.to(`display:${eventId}`).emit('checkin:count', { totalCount })

  res.json({ ok: true })
})

// ── Endpoint interno para refresh do QR Code ──────────────────────────────
app.post('/internal/qr-refresh', (req, res) => {
  const secret = req.headers['x-internal-secret']
  if (secret !== INTERNAL_SECRET) {
    return res.status(403).json({ error: 'Forbidden' })
  }

  const { eventId, token, qrCodeDataUrl, expiresAt } = req.body

  io.to(`display:${eventId}`).emit('qr:refresh', {
    eventId,
    token,
    qrCodeDataUrl,
    expiresAt,
  })

  res.json({ ok: true })
})

httpServer.listen(PORT, () => {
  console.log(`🔌 Socket.IO server running on port ${PORT}`)
})
