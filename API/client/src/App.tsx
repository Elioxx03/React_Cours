import { useReducer, useState } from 'react'
import { GameScene } from './components/GameScene.tsx'
import { LobbyScreen } from './components/LobbyScreen.tsx'
import { OverScreen } from './components/OverScreen.tsx'
import { OnlineScreen } from './components/online/OnlineScreen.tsx'
import { SessionContext, initialSession, sessionReducer } from './state/session.ts'

type Mode = 'solo' | 'online'

export function App() {
  const [mode, setMode] = useState<Mode>('online')
  const [session, dispatch] = useReducer(sessionReducer, initialSession)

  return (
    <SessionContext value={{ session, dispatch }}>
      <header className="row">
        <h1>Arène</h1>
        <nav className="row" style={{ marginLeft: 'auto' }}>
          <button className={mode === 'solo' ? 'primary' : ''} onClick={() => setMode('solo')}>
            Solo
          </button>
          <button className={mode === 'online' ? 'primary' : ''} onClick={() => setMode('online')}>
            En ligne
          </button>
        </nav>
      </header>

      {mode === 'online' && <OnlineScreen />}

      {mode === 'solo' && session.screen === 'lobby' && <LobbyScreen />}
      {mode === 'solo' && session.screen === 'playing' && (
        <GameScene level={session.level} players={session.players} bots={session.bots} onOver={(final) => dispatch({ type: 'finish', final })} />
      )}
      {mode === 'solo' && session.screen === 'over' && <OverScreen session={session} />}
    </SessionContext>
  )
}
