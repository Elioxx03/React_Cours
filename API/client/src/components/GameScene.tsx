// Le moteur dans React : un canvas, une instance de Game créée dans un effet, nettoyée au démontage.
// React ne redessine pas le canvas : le renderer le fait à chaque tick. React n'affiche que le HUD.

import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import { Game } from '../../../shared/src/engine/game.ts'
import type { GameState, Level, PlayerSetup } from '../../../shared/src/engine/types.ts'
import { useBots, type BotSettings } from '../hooks/useBots.ts'
import { ARROWS, WASD, bindKeyboard } from '../input.ts'
import { createRenderer } from '../renderer.ts'

type Props = {
  readonly level: Level
  readonly players: readonly PlayerSetup[]
  readonly bots: BotSettings
  readonly onOver: (final: GameState) => void
}

const BOT_COLORS = ['#9aa3b8', '#7c86a3', '#5f6a8a', '#8fa0c8', '#b3bdd6', '#6b7aa8']

export function GameScene({ level, players, bots, onOver }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [scores, setScores] = useState<Readonly<Record<string, number>>>({})
  const [game, setGame] = useState<Game | null>(null)

  // Les bots sont des joueurs comme les autres pour le moteur ; seule leur direction vient d'un calcul.
  const botSetups = useMemo(
    () => Array.from({ length: bots.count }, (_, i): PlayerSetup => ({ id: `bot${i + 1}`, name: `Bot ${i + 1}`, color: BOT_COLORS[i % BOT_COLORS.length] })),
    [bots.count],
  )
  const botIds = useMemo(() => botSetups.map((b) => b.id), [botSetups])
  const everyone = useMemo(() => [...players, ...botSetups], [players, botSetups])
  const elapsed = useBots(game, botIds, bots)

  // La version « toujours à jour » de onOver, sans que l'effet dépende d'elle :
  // sinon chaque re-rendu du parent relancerait la partie.
  const handleOver = useEffectEvent((final: GameState) => onOver(final))

  useEffect(() => {
    const canvas = canvasRef.current
    if (canvas === null) return

    const game = new Game(level, everyone)
    setGame(game)
    const draw = createRenderer(canvas, game.snapshot)
    draw(game.snapshot)
    setScores(Object.fromEntries(everyone.map((p) => [p.id, 0])))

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
      setGame(null)
      cleanups.forEach((cleanup) => cleanup())
    }
  }, [level, players, everyone])

  return (
    <section className="panel">
      <div className="row">
        {everyone.map((p) => (
          <score-board key={p.id} value={scores[p.id] ?? 0} label={p.name} style={{ color: p.color }} />
        ))}
        <span className="muted" style={{ marginLeft: 'auto' }}>
          {bots.count > 0 ? `bots : ${elapsed.toFixed(1)} ms (${bots.mode === 'worker' ? 'worker' : 'principal'})` : players.length > 1 ? 'Flèches · ZQSD' : 'Flèches ou ZQSD'}
        </span>
      </div>
      <canvas ref={canvasRef} width={600} height={440} />
    </section>
  )
}
