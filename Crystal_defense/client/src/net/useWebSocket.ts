// Un hook pour une connexion WebSocket : ouverture, reconnexion, envoi typé, réception validée.
//
//   const { status, send } = useWebSocket((message) => dispatch(message))
//
// - `status` : 'connecting' | 'open' | 'closed'
// - `send(message)` : n'envoie que si la connexion est ouverte, sérialise en JSON
// - `onMessage` reçoit uniquement des ServerMessage valides (parseServerMessage)
// - reconnexion automatique avec attente croissante (1 s, 2 s, 4 s, 8 s max)

import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react'
import { parseServerMessage, type ClientMessage, type ServerMessage } from '../../../shared/src/protocol.ts'

export type SocketStatus = 'connecting' | 'open' | 'closed'

/** ws:// en http, wss:// en https ; même hôte que la page (Vite relaie en dev, Node sert en prod). */
export function socketUrl(): string {
  const protocol = location.protocol === 'https:' ? 'wss' : 'ws'
  return `${protocol}://${location.host}/ws`
}

export function useWebSocket(onMessage: (message: ServerMessage) => void) {
  const [status, setStatus] = useState<SocketStatus>('connecting')
  const socketRef = useRef<WebSocket | null>(null)
  const handleMessage = useEffectEvent(onMessage)

  // ACTIVITÉ S7 (connexion) puis S8 (reconnexion) :
  //   1. Créer `new WebSocket(socketUrl())`, la garder dans socketRef.current.
  //   2. onopen → setStatus('open') ; onmessage → parseServerMessage(event.data), ignorer null (console.warn),
  //      sinon handleMessage(message) ; onclose → setStatus('closed'), socketRef.current = null ; onerror → socket.close().
  //   3. Nettoyage : fermer la connexion au démontage (et ne pas se reconnecter dans ce cas).
  //   4. S8 : à la fermeture non voulue, réessayer après 1 s, 2 s, 4 s… (max 8 s) ; remettre le compteur à 0 à l'ouverture.
useEffect(() => {
  let attempt = 0
  let closedByUs = false
  let retryTimer: ReturnType<typeof setTimeout> | null = null

  function connect() {
    if (closedByUs) return

    setStatus('connecting')

    const socket = new WebSocket(socketUrl())
    socketRef.current = socket

    socket.onopen = () => {
      setStatus('open')
      attempt = 0
      console.log('Je suis ouvert')
    }

    socket.onmessage = (event) => {
      const message = parseServerMessage(event.data)
      console.log('Je suis un message')

      if (message === null) {
        console.warn('Message invalide')
        return
      }

      handleMessage(message)
    }

    socket.onclose = () => {
      if (socketRef.current !== socket) return

      setStatus('closed')
      socketRef.current = null

      if (closedByUs) return

      retryTimer = setTimeout(
        connect,
        Math.min(1000 * 2 ** attempt++, 8000)
      )
    }

    socket.onerror = () => {
      console.log('Je suis une erreur')
      socket.close()
    }
  }

  connect()

  return () => {
    closedByUs = true

    if (retryTimer !== null) {
      clearTimeout(retryTimer)
    }

    socketRef.current?.close()
    socketRef.current = null
  }
}, [])

  const send = useCallback((message: ClientMessage): void => {
    const socket = socketRef.current
    if (socket !== null && socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message))
  }, [])

  return { status, send }
}
