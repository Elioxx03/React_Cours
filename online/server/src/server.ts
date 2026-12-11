// Le serveur : HTTP pour le client construit, WebSocket sur /ws pour le jeu.

import { createServer } from 'node:http'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { WebSocketServer, type WebSocket } from 'ws'
import { parseClientMessage } from '../../shared/src/protocol.ts'
import { loadLevels } from './levels.ts'
import { Room } from './room.ts'
import { serveStatic } from './static.ts'

const here = dirname(fileURLToPath(import.meta.url))
const PORT = Number(process.env.PORT ?? 8080)

const levels = loadLevels(join(here, '../../shared/levels'))
const rooms = new Map<string, Room>()

function roomFor(code: string): Room {
  const existing = rooms.get(code)
  if (existing !== undefined) return existing
  const room = new Room(code, levels)
  rooms.set(code, room)
  return room
}

const http = createServer(serveStatic(join(here, '../../client/dist')))
const wss = new WebSocketServer({ server: http, path: '/ws' })

wss.on('connection', (socket: WebSocket) => {
  // Une connexion n'appartient à aucune salle tant qu'elle n'a pas envoyé `join`.
  let room: Room | null = null
  let memberId: string | null = null

  socket.on('message', (raw) => {
    const message = parseClientMessage(raw.toString())
    if (message === null) {
      socket.send(JSON.stringify({ type: 'error', message: 'Message invalide' }))
      return
    }
    if (message.type === 'join') {
      if (room !== null && memberId !== null) room.leave(memberId)
      room = roomFor(message.room)
      memberId = room.join(message.name, message.color, { send: (data) => socket.send(data) })
      console.log(`[${room.code}] + ${message.name} (${room.size})`)
      return
    }
    if (room !== null && memberId !== null) room.handle(memberId, message)
  })

  socket.on('close', () => {
    if (room === null || memberId === null) return
    room.leave(memberId)
    console.log(`[${room.code}] - ${memberId} (${room.size})`)
    if (room.size === 0) rooms.delete(room.code)
  })
})

http.listen(PORT, () => console.log(`Arène · http://localhost:${PORT} · ws://localhost:${PORT}/ws`))
