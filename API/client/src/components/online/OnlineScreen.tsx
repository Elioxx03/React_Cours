// Le mode en ligne : une connexion, un reducer alimenté par les messages du serveur, trois écrans.

import { useCallback, useEffect, useReducer, useState } from 'react'
import type { Direction } from '../../../../shared/src/engine/types.ts'
import type { GeoPosition } from '../../../../shared/src/protocol.ts'
import { initialOnline, onlineReducer } from '../../net/online.ts'
import { useWebSocket } from '../../net/useWebSocket.ts'
import { Chat } from './Chat.tsx'
import { Cursors } from './Cursors.tsx'
import { JoinForm } from './JoinForm.tsx'
import { OnlineGame } from './OnlineGame.tsx'
import { OnlineLobby } from './OnlineLobby.tsx'
import { OnlineOver } from './OnlineOver.tsx'
import { PlayersMap } from './PlayersMap.tsx'
import { PositionPicker } from './PositionPicker.tsx'

type JoinInfo = { readonly room: string; readonly name: string; readonly color: string }

export function OnlineScreen() {
  const [online, dispatch] = useReducer(onlineReducer, initialOnline)
  const [join, setJoin] = useState<JoinInfo | null>(null)
  const { status, send } = useWebSocket(dispatch)

  // À chaque (re)connexion ouverte, on (re)joint la salle : après une coupure, le serveur nous a oubliés.
useEffect(() => {
  if (status === 'open' && join !== null) {
    console.log('JOIN ENVOYÉ :', join)
    send({ type: 'join', ...join })
  }
}, [status, join, send])

  const turn = useCallback((direction: Direction) => send({ type: 'turn', direction }), [send])
  // ACTIVITÉ S10 (10 min) : publier la position au serveur : send({ type: 'position', position }).
  const share = useCallback((position: GeoPosition) => {
  send({
    type: 'position',
    position: position
  })
}, [send])

  return (
    <>
      <p className="muted">
        Connexion : <span className={status === 'open' ? 'ready' : 'error'}>{status}</span>
        {online.error !== null && (
          <>
            {' · '}
            <span className="error">{online.error}</span>{' '}
            <button type="button" onClick={() => dispatch({ type: 'dismissError' })}>
              ok
            </button>
          </>
        )}
      </p>

      {join === null && <JoinForm onJoin={(room, name, color) => setJoin({ room, name, color })} />}

      {join !== null && online.phase === 'lobby' && (
        <section className="panel">
          <Cursors players={online.players} you={online.you} onMove={(x, y) => send({ type: 'cursor', x, y })}>
            <OnlineLobby
              you={online.you}
              room={online.room}
              players={online.players}
              levels={online.levels}
              onReady={(ready) => send({ type: 'ready', ready })}
              onStart={(levelFile) => send({ type: 'start', levelFile })}
            />
          </Cursors>
          <Chat lines={online.chat} you={online.you} onSend={(text) => send({ type: 'chat', text })} />
          <div className="chat">
            <h2>D'où jouent les joueurs</h2>
            <PositionPicker onPosition={share} />
            <PlayersMap players={online.players} />
          </div>
        </section>
      )}

      {join !== null && online.phase === 'playing' && online.state !== null && (
        <OnlineGame state={online.state} you={online.you} onTurn={turn} />
      )}

      {join !== null && online.phase === 'over' && online.state !== null && (
        <OnlineOver state={online.state} you={online.you} onBack={() => dispatch({ type: 'backToLobby' })} />
      )}
    </>
  )
}
