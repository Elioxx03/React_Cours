// Des bots pour Arène : pur calcul sur un GameState, aucune dépendance au DOM ni au réseau.
// Tourne dans le thread principal, dans un Web Worker (S11) ou sur le serveur : le même code.
//
// Stratégie : pour chacune des trois directions possibles, simuler `depth` coups en avant
// (arbre de 3^depth feuilles) et mesurer l'espace libre atteignable depuis la tête (remplissage).
// La direction retenue est celle qui garde le plus d'espace ; à égalité, celle qui rapproche d'une cible.
// `depth` est le bouton qui rend le calcul lourd : c'est voulu, pour voir le thread principal saturer.

import { isFree, nextHead, opposite, samePoint } from './rules.ts'
import type { Direction, GameState, Player, Point } from './types.ts'

const DIRECTIONS: readonly Direction[] = ['up', 'down', 'left', 'right']

/** Les directions qu'un joueur peut prendre (tout sauf le demi‑tour). */
export function candidates(player: Player): Direction[] {
  return DIRECTIONS.filter((d) => d !== opposite(player.direction))
}

/** Nombre de cases libres atteignables depuis `from`, plafonné à `limit` (remplissage en largeur). */
export function reachableArea(state: GameState, from: Point, limit = 400): number {
  const { width } = state.level
  const seen = new Set<number>()
  const queue: Point[] = [from]
  const key = (p: Point): number => p.y * width + p.x
  if (!isFree(state, from)) return 0
  seen.add(key(from))
  while (queue.length > 0 && seen.size < limit) {
    const p = queue.shift() as Point
    for (const d of DIRECTIONS) {
      const n = nextHead(p, d)
      const k = key(n)
      if (seen.has(k) || !isFree(state, n)) continue
      seen.add(k)
      queue.push(n)
    }
  }
  return seen.size
}

/** L'état après que `player` a avancé d'une case dans `direction` (les autres restent immobiles). */
function advance(state: GameState, player: Player, direction: Direction): { state: GameState; player: Player } {
  const head = nextHead(player.trail[0], direction)
  const moved: Player = { ...player, direction, trail: [head, ...player.trail].slice(0, player.trail.length + 1) }
  return { state: { ...state, players: state.players.map((p) => (p.id === player.id ? moved : p)) }, player: moved }
}

/** Score d'une direction : espace libre au bout de `depth` coups (le meilleur chemin), 0 si on meurt. */
export function evaluate(state: GameState, player: Player, direction: Direction, depth: number): number {
  const head = nextHead(player.trail[0], direction)
  if (!isFree(state, head)) return 0
  if (depth <= 1) return reachableArea(state, head)
  const next = advance(state, player, direction)
  return Math.max(...candidates(next.player).map((d) => evaluate(next.state, next.player, d, depth - 1)))
}

function distanceToNearestTarget(state: GameState, p: Point): number {
  if (state.targets.length === 0) return 0
  return Math.min(...state.targets.map((t) => Math.abs(t.x - p.x) + Math.abs(t.y - p.y)))
}

/** La direction choisie pour un joueur, ou `undefined` s'il est mort ou inconnu. */
export function chooseDirection(state: GameState, playerId: string, depth = 2): Direction | undefined {
  const player = state.players.find((p) => p.id === playerId)
  if (player === undefined || !player.alive) return undefined
  const scored = candidates(player).map((direction) => ({
    direction,
    space: evaluate(state, player, direction, depth),
    distance: distanceToNearestTarget(state, nextHead(player.trail[0], direction)),
  }))
  scored.sort((a, b) => b.space - a.space || a.distance - b.distance)
  const best = scored[0]
  // Une cible adjacente vaut toujours le coup si la case est sûre.
  const eating = scored.find((s) => s.space > 0 && state.targets.some((t) => samePoint(t, nextHead(player.trail[0], s.direction))))
  return (eating ?? best).direction
}

/** Les directions de tous les bots, en une passe. */
export function chooseAll(state: GameState, botIds: readonly string[], depth: number): Record<string, Direction> {
  const result: Record<string, Direction> = {}
  for (const id of botIds) {
    const direction = chooseDirection(state, id, depth)
    if (direction !== undefined) result[id] = direction
  }
  return result
}
