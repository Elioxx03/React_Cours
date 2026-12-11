import type { GameState } from '../../../../shared/src/engine/types.ts'
import { ScoreBoard } from '../ScoreBoard.tsx'

type Props = { readonly state: GameState; readonly you: string | null; readonly onBack: () => void }

export function OnlineOver({ state, you, onBack }: Props) {
  const ranked = [...state.players].sort((a, b) => b.score - a.score)
  return (
    <section className="panel">
      <h2>Partie terminée · {state.level.name}</h2>
      {ranked.map((p, i) => (
        <ScoreBoard key={p.id} value={p.score} label={`${i + 1}. ${p.name}${p.id === you ? ' (vous)' : ''}`} />
      ))}
      <div className="row">
        <button className="primary" onClick={onBack}>
          Retour au lobby
        </button>
      </div>
    </section>
  )
}
