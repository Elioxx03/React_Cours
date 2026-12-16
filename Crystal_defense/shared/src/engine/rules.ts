
 // Règles du jeu : des fonctions pures.
 // Aucune ne modifie son argument ; chacune renvoie une nouvelle valeur.

import {
  type Direction,
  type GameState,
  type Inputs,
  type Level,
  type Player,
  type PlayerSetup,
  type Point,
} from './types.ts'

/** La case suivante à partir d'une position et d'une direction. L'axe y pointe vers le bas. */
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

/** Le point est-il dans la grille ? */
export function inside(level: Level, p: Point): boolean {
  return p.x >= 0 && p.y >= 0 && p.x < level.width && p.y < level.height
}

/** Une case est libre si elle est dans la grille et hors des murs. */
export function isFree(state: GameState, p: Point): boolean {
  if (!inside(state.level, p)) return false
  return !state.level.walls.some((wall) => samePoint(wall, p))
}

/** Déplace un joueur d'une case si une direction est demandée. */
export function movePlayer( /* PARTIE AVEC IA À EXPLIQUER DANS RAPPORT */
  state: GameState,
  player: Player,
  wanted: Direction | null | undefined
): Player {
  if (!player.alive || wanted == null) {
    return player
  }

  const position = nextHead(player.position, wanted)

  if (!isFree(state, position)) {
    return player
  }

  return {
    ...player,
    direction: wanted,
    position
  }
}

/** Crée l'état de départ : chaque joueur sur son point de départ, avec le cristal central. */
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
      direction: spawn.direction,
      position: { x: spawn.x, y: spawn.y },
      hp: 100,
      maxHp: 100,
      alive: true,
      score: 0
    }
  })

  return {
    level,
    players,
    targets: [],
    crystal,
    tick: 0,
    status: 'idle'
  }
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

/*Fais une betise avec ctrl Z donc du regenerer */