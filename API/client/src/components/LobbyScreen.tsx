import { useState } from 'react'
import { loadLevel } from '../levels.ts'
import { useSession } from '../state/session.ts'
import { LevelPicker } from './LevelPicker.tsx'
import { Lobby } from './Lobby.tsx'

export function LobbyScreen() {
  const { session, dispatch } = useSession()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const canStart = session.players.length > 0 && session.players.every((p) => p.ready) && !loading

  const start = async (): Promise<void> => {
    setLoading(true)
    setError(null)
    try {
      const level = await loadLevel(session.levelFile)
      dispatch({ type: 'start', level })
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e))
      setLoading(false)
    }
  }

  return (
    <>
      <Lobby
        players={session.players}
        onAdd={(name, color) => dispatch({ type: 'addPlayer', name, color })}
        onRemove={(id) => dispatch({ type: 'removePlayer', id })}
        onToggleReady={(id) => dispatch({ type: 'toggleReady', id })}
      />
      <section className="panel">
        <LevelPicker value={session.levelFile} onChange={(levelFile) => dispatch({ type: 'chooseLevel', levelFile })} />
        <div className="row">
          <label className="row">
            <span className="muted">Bots</span>
            <select value={session.bots.count} onChange={(e) => dispatch({ type: 'setBots', bots: { count: Number(e.target.value) } })}>
              {[0, 1, 2, 3, 4, 6].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label className="row">
            <span className="muted">Profondeur</span>
            <input
              type="range"
              min={1}
              max={7}
              value={session.bots.depth}
              onChange={(e) => dispatch({ type: 'setBots', bots: { depth: Number(e.target.value) } })}
            />
            <span>{session.bots.depth}</span>
          </label>
          <label className="row">
            <span className="muted">Calcul</span>
            <select value={session.bots.mode} onChange={(e) => dispatch({ type: 'setBots', bots: { mode: e.target.value === 'main' ? 'main' : 'worker' } })}>
              <option value="main">thread principal</option>
              <option value="worker">Web Worker</option>
            </select>
          </label>
        </div>
        <div className="row">
          <button className="primary" onClick={start} disabled={!canStart}>
            {loading ? 'Chargement…' : 'Lancer la partie'}
          </button>
          {!canStart && !loading && <span className="muted">Tous les joueurs doivent être prêts</span>}
          {error !== null && <span className="error">{error}</span>}
        </div>
      </section>
    </>
  )
}
