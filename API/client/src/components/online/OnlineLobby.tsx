import { useState } from 'react'
import type { LevelEntry } from '../../../../shared/src/levels.ts'
import type { Presence } from '../../../../shared/src/protocol.ts'

type Props = {
  readonly you: string | null
  readonly room: string | null
  readonly players: readonly Presence[]
  readonly levels: readonly LevelEntry[]
  readonly onReady: (ready: boolean) => void
  readonly onStart: (levelFile: string) => void
}

export function OnlineLobby({ you, room, players, levels, onReady, onStart }: Props) {
  const [levelFile, setLevelFile] = useState('')
  const me = players.find((p) => p.id === you)
  const host = players[0]
  const iAmHost = host !== undefined && host.id === you
  const everyoneReady = players.length > 0 && players.every((p) => p.ready)
  const chosen = levelFile !== '' ? levelFile : (levels[0]?.file ?? '')

  return (
    <>
      <h2>
        Salle <strong>{room}</strong> · {players.length} joueur(s)
      </h2>
      <ul>
        {players.map((p) => (
          <li key={p.id}>
            <span className="swatch" style={{ background: p.color }} />
            <span>
              {p.name}
              {p.id === host?.id && <span className="muted"> (hôte)</span>}
              {p.id === you && <span className="muted"> (vous)</span>}
            </span>
            {p.id === you ? (
              <button type="button" onClick={() => onReady(!p.ready)} className={p.ready ? 'ready' : ''}>
                {p.ready ? 'Prêt ✓' : 'Pas prêt'}
              </button>
            ) : (
              <span className={p.ready ? 'ready' : 'muted'}>{p.ready ? 'prêt' : 'pas prêt'}</span>
            )}
          </li>
        ))}
      </ul>
      <div className="row">
        <label className="row">
          <span className="muted">Niveau</span>
          <select value={chosen} onChange={(e) => setLevelFile(e.target.value)} disabled={!iAmHost}>
            {levels.map((entry) => (
              <option key={entry.file} value={entry.file}>
                {entry.name}
              </option>
            ))}
          </select>
        </label>
        {iAmHost ? (
          <button className="primary" onClick={() => onStart(chosen)} disabled={!everyoneReady || chosen === ''}>
            Lancer la partie
          </button>
        ) : (
          <span className="muted">{host?.name ?? "L'hôte"} lancera la partie</span>
        )}
        {!everyoneReady && me !== undefined && <span className="muted">Tout le monde doit être prêt</span>}
      </div>
    </>
  )
}
