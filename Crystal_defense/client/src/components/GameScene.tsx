// Le moteur dans React : un canvas, une instance de Game créée dans un effet, nettoyée au démontage.
// React ne redessine pas le canvas : le renderer le fait à chaque tick. React n'affiche que le HUD.

import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { Game } from '../../../shared/src/engine/game.ts'
import type { GameState, Level, PlayerSetup } from '../../../shared/src/engine/types.ts'
import { ARROWS, WASD, bindKeyboard } from '../input.ts'
import { createRenderer } from '../renderer.ts'

type Props = {
  readonly level: Level
  readonly players: readonly PlayerSetup[]
  readonly onOver: (final: GameState) => void
}

export function GameScene({ level, players, onOver }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [scores, setScores] = useState<Readonly<Record<string, number>>>({})

  // La version « toujours à jour » de onOver, sans que l'effet dépende d'elle :
  // sinon chaque re-rendu du parent relancerait la partie.
  const handleOver = useEffectEvent((final: GameState) => onOver(final))

  useEffect(() => {
    const canvas = canvasRef.current
    if (canvas === null) return

    const game = new Game(level, players)
    const draw = createRenderer(canvas, game.snapshot)
    draw(game.snapshot)
    setScores(Object.fromEntries(players.map((p) => [p.id, 0])))

    const [first, second] = players
    const cleanups = [
      game.events.on('tick', draw),
      game.events.on('score', ({ playerId, score }) => setScores((s) => ({ ...s, [playerId]: score }))),
      game.events.on('over', handleOver),
      first !== undefined ? bindKeyboard((d) => game.turn(first.id, d), ARROWS) : () => {},
      second !== undefined ? bindKeyboard((d) => game.turn(second.id, d), WASD) : () => {},
    ]
    game.start()

    return () => {
      game.stop()
      cleanups.forEach((cleanup) => cleanup())
    }
  }, [level, players])

  return (
    <section className="panel">
      <div className="row">
        {players.map((p) => (
          <score-board key={p.id} value={scores[p.id] ?? 0} label={p.name} style={{ color: p.color }} />
        ))}
        <span className="muted" style={{ marginLeft: 'auto' }}>
          {players.length > 1 ? 'Flèches · ZQSD' : 'Flèches ou ZQSD'}
        </span>
      </div>
      <canvas ref={canvasRef} width={600} height={440} />
    </section>
  )
}
