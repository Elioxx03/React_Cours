// La partie en ligne : le serveur envoie l'état, on le dessine ; on envoie nos virages.
// Aucune règle du jeu ne tourne ici : le client est un écran et un clavier.

import { useEffect, useRef } from 'react'
import type { Direction, GameState } from '../../../../shared/src/engine/types.ts'
import { ARROWS, WASD, bindKeyboard } from '../../input.ts'
import { createRenderer } from '../../renderer.ts'

type Props = { readonly state: GameState; readonly you: string | null; readonly onTurn: (direction: Direction) => void }

export function OnlineGame({ state, you, onTurn }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const drawRef = useRef<((state: GameState) => void) | null>(null)

  // Le renderer est créé une fois par niveau (la taille des cases en dépend).
  useEffect(() => {
    const canvas = canvasRef.current
    if (canvas === null) return
    drawRef.current = createRenderer(canvas, state)
    drawRef.current(state)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- volontaire : dépend du niveau, pas de chaque tick
  }, [state.level])

  // À chaque nouvel état reçu, on redessine.
  useEffect(() => {
    drawRef.current?.(state)
  }, [state])

  // Flèches et ZQSD pilotent le même joueur : nous.
  useEffect(() => {
    const unbindArrows = bindKeyboard(onTurn, ARROWS)
    const unbindWasd = bindKeyboard(onTurn, WASD)
    return () => {
      unbindArrows()
      unbindWasd()
    }
  }, [onTurn])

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
