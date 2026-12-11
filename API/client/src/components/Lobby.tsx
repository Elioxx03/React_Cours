// Le lobby : formulaire contrôlé + liste + remontée d'état.
// L'état des joueurs ne vit pas ici : il est dans la session, le lobby reçoit des props et des callbacks.

import { useState, type FormEvent } from 'react'
import { MAX_PLAYERS, type PlayerDraft } from '../state/session.ts'

type Props = {
  readonly players: readonly PlayerDraft[]
  readonly onAdd: (name: string, color: string) => void
  readonly onRemove: (id: string) => void
  readonly onToggleReady: (id: string) => void
}

export function Lobby({ players, onAdd, onRemove, onToggleReady }: Props) {
  const [name, setName] = useState('')
  const [color, setColor] = useState('#ff5c8a')
  const full = players.length >= MAX_PLAYERS

  const submit = (event: FormEvent): void => {
    event.preventDefault()
    const trimmed = name.trim()
    if (trimmed === '' || full) return
    onAdd(trimmed, color)
    setName('')
  }

  return (
    <section className="panel">
      <h2>Joueurs</h2>
      <ul>
        {players.map((p) => (
          <li key={p.id}>
            <span className="swatch" style={{ background: p.color }} />
            <span>{p.name}</span>
            <button type="button" onClick={() => onToggleReady(p.id)} className={p.ready ? 'ready' : ''}>
              {p.ready ? 'Prêt ✓' : 'Pas prêt'}
            </button>
            <button type="button" onClick={() => onRemove(p.id)} aria-label={`Retirer ${p.name}`}>
              ×
            </button>
          </li>
        ))}
      </ul>
      <form className="row" onSubmit={submit}>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Pseudo"
          maxLength={16}
          disabled={full}
        />
        <input type="color" value={color} onChange={(e) => setColor(e.target.value)} aria-label="Couleur" />
        <button type="submit" disabled={full || name.trim() === ''}>
          Ajouter
        </button>
        {full && <span className="muted">{MAX_PLAYERS} joueurs maximum (flèches et ZQSD)</span>}
      </form>
    </section>
  )
}
