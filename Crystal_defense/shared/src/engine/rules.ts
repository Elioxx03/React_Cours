// Règles du jeu : des fonctions pures.
// Aucune ne modifie son argument ; chacune renvoie une nouvelle valeur.

import {
  BASE_LENGTH,
  TARGET_COUNT,
  type Direction,
  type GameState,
  type Inputs,
  type Level,
  type Player,
  type PlayerSetup,
  type Point,
} from './types.ts'

/** Direction opposée : on ne peut pas faire demi‑tour sur place. */
export function opposite(direction: Direction): Direction {
  switch (direction) {
    case 'up':
      return 'down'
    case 'down':
      return 'up'
    case 'left':
      return 'right'
    case 'right':
      return 'left'
  }
}

/** La case suivante à partir d'une tête et d'une direction. L'axe y pointe vers le bas. */
export function nextHead(head: Point, direction: Direction): Point {
  switch (direction) {
    case 'up':
      return { x: head.x, y: head.y - 1 }
    case 'down':
      return { x: head.x, y: head.y + 1 }
    case 'left':
      return { x: head.x - 1, y: head.y }
    case 'right':
      return { x: head.x + 1, y: head.y }
  }
}

export function samePoint(a: Point, b: Point): boolean {
  return a.x === b.x && a.y === b.y
}

/** Le point est‑il dans la grille ? */
export function inside(level: Level, p: Point): boolean {
  return p.x >= 0 && p.y >= 0 && p.x < level.width && p.y < level.height
}

/** Une case est libre si elle est dans la grille et hors des murs. */
export function isFree(state: GameState, p: Point): boolean {
  if (!inside(state.level, p)) return false
  return !state.level.walls.some((wall) => samePoint(wall, p))
}

/** Toutes les cases libres de la grille (hors cibles déjà posées). */
export function freeCells(state: GameState): Point[] {
  const { width, height } = state.level
  return Array.from({ length: height }, (_, y) =>
    Array.from({ length: width }, (_, x) => ({ x, y })),
  )
    .flat()
    .filter((p) => isFree(state, p))
    .filter((p) => !state.targets.some((t) => samePoint(t, p)))
}

/**
 * Ajoute une cible sur une case libre tirée au hasard.
 * `random` est injecté (et non `Math.random` en dur) pour que les tests et le serveur
 * puissent rejouer une partie à l'identique.
 */
export function spawnTarget(state: GameState, random: () => number): GameState {
  const cells = freeCells(state)
  if (cells.length === 0) return state
  const cell = cells[Math.floor(random() * cells.length)]
  return { ...state, targets: [...state.targets, cell] }
}


/** Déplace un joueur d'une case si une direction est demandée. */
export function movePlayer( /*PARTIE AVEC IA A EXPLIQUER DANS RAPPORT*/
  state: GameState,
  player: Player,
  wanted: Direction | undefined
): Player {
  if (!player.alive || wanted === undefined) {
    return player
  }

  const position = nextHead(player.position, wanted)

  if (!inside(state.level, position)) {
    return player
  }

  return {
    ...player,
    direction: wanted,
    position
  }
}

/** Complète les cibles jusqu'à TARGET_COUNT (sans faire avancer personne). */
export function withTargets(state: GameState, random: () => number): GameState {
  let next = state
  while (next.targets.length < TARGET_COUNT) {
    const spawned = spawnTarget(next, random)
    if (spawned === next) break // plus aucune case libre
    next = spawned
  }
  return next
}

/** Crée l'état de départ : chaque joueur sur son point de départ, aucune cible. */
export function createState(level: Level, setups: readonly PlayerSetup[]): GameState {
    const crystal = {
  position: {
    x: Math.floor(level.width / 2),
    y: Math.floor(level.height / 2)
  },
  hp: 100,
  maxHp: 100
}

  const players = setups.map((setup, i): Player => {
    const spawn = level.spawns[i % level.spawns.length]
    return {
      ...setup,
      hp : 100,
      maxHp :100,
      direction: spawn.direction,
      position: { x: spawn.x, y: spawn.y },
      alive: true,
      score: 0,
    }
  })
  return { level, players, targets: [],crystal, tick: 0, status: 'idle', }
}


/** Un tick complet : déplace les joueurs selon leurs commandes. */
export function step(
  state: GameState,
  inputs: Inputs,
  _random: () => number
): GameState {
  if (state.status !== 'running') {
    return state
  }

  const players = state.players.map((player) =>
    movePlayer(state, player, inputs[player.id])
  )

  return {
    ...state,
    players,
    tick: state.tick + 1
  }
}

