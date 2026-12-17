// La partie en ligne : le serveur envoie l'état, on le dessine ; on envoie nos virages.
// Aucune règle du jeu ne tourne ici : le client est un écran et un clavier.

import { useEffect, useRef } from 'react'
import type { Direction, GameState } from '../../../../shared/src/engine/types.ts'
import { ARROWS, WASD, bindKeyboard } from '../../input.ts'
import { createRenderer } from '../../renderer.ts'

type Props = { readonly state: GameState; readonly you: string | null; readonly onMove: (direction: Direction | null) => void }

export function OnlineGame({ state, you, onMove }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const drawRef = useRef<((state: GameState) => void) | null>(null)

  useEffect(() => {
  const canvas = canvasRef.current

  if (canvas === null) return

  drawRef.current = createRenderer(canvas, state)
  drawRef.current(state)

}, [state.level])

  useEffect(() => {
    drawRef.current?.(state)
}, [state])

useEffect(() => {
    const stopKeyboard = bindKeyboard(onMove, ARROWS)


  return () => {
    stopKeyboard()
  }
}, [onMove])

  // ACTIVITÉ S9 :
  //   1. Un effet dépendant de [state.level] : créer le renderer (createRenderer(canvas, state)) dans drawRef.current
  //      et dessiner une première fois. Pas de dépendance à `state` entier : la taille des cases ne change qu'avec le niveau.
  //   2. Un effet dépendant de [state] : drawRef.current?.(state).
  //   3. Un effet dépendant de [onTurn] : bindKeyboard(onTurn, ARROWS) et bindKeyboard(onTurn, WASD), débranchés au nettoyage.
  void canvasRef
  void drawRef
  void createRenderer
  void bindKeyboard
  void ARROWS
  void WASD
  void onMove

  return (
    <section className="panel">
      <div className="row">
        {state.players.map((p) => (
          <score-board
            key={p.id}
            value={p.score}
            label={p.id === you ? `${p.name} (vous)` : p.name}
            style={{ color: p.color, opacity: p.alive ? 1 : 0.4 }}
          />
        ))}
        <span className="muted" style={{ marginLeft: 'auto' }}>
          tick {state.tick}
        </span>
      </div>
      <canvas ref={canvasRef} width={600} height={440} />
    </section>
  )
}
