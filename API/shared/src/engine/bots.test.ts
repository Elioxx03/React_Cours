import { describe, expect, it } from 'vitest'
import { chooseDirection, reachableArea } from './bots.ts'
import { createState } from './rules.ts'
import type { GameState, Level } from './types.ts'

const level: Level = {
  name: 'bots',
  width: 8,
  height: 6,
  walls: [
    { x: 4, y: 0 }, { x: 4, y: 1 }, { x: 4, y: 2 }, { x: 4, y: 3 }, { x: 4, y: 4 }, // un mur vertical presque complet
  ],
  spawns: [{ x: 3, y: 2, direction: 'right' }],
}

function running(): GameState {
  return { ...createState(level, [{ id: 'bot', name: 'Bot', color: '#888' }]), status: 'running' }
}

describe('reachableArea', () => {
  it('compte les cases libres accessibles', () => {
    const state = running()
    // 48 cases - 5 murs - 1 tête = 42 libres, toutes reliées par la ligne y=5
    expect(reachableArea(state, { x: 0, y: 0 })).toBe(42)
  })
  it('renvoie 0 depuis un mur', () => {
    expect(reachableArea(running(), { x: 4, y: 0 })).toBe(0)
  })
})

describe('chooseDirection', () => {
  it('ne fonce jamais dans un mur quand une autre issue existe', () => {
    const state = running() // tête en (3,2), mur juste à droite en (4,2)
    expect(chooseDirection(state, 'bot', 1)).not.toBe('right')
  })
  it('choisit une cible adjacente sûre', () => {
    const state: GameState = { ...running(), targets: [{ x: 3, y: 1 }] }
    expect(chooseDirection(state, 'bot', 2)).toBe('up')
  })
  it('renvoie undefined pour un joueur mort ou inconnu', () => {
    const state = running()
    const dead: GameState = { ...state, players: [{ ...state.players[0], alive: false }] }
    expect(chooseDirection(dead, 'bot')).toBeUndefined()
    expect(chooseDirection(state, 'nobody')).toBeUndefined()
  })
  it('regarde plus loin avec une profondeur plus grande', () => {
    // Un couloir sans issue à gauche de longueur 2 : en profondeur 1 il paraît aussi bon que le reste, pas en profondeur 3.
    const trap: Level = {
      name: 'trap',
      width: 10,
      height: 5,
      walls: [
        { x: 0, y: 1 }, { x: 1, y: 1 }, { x: 2, y: 1 }, { x: 3, y: 1 },
        { x: 0, y: 3 }, { x: 1, y: 3 }, { x: 2, y: 3 }, { x: 3, y: 3 },
      ],
      spawns: [{ x: 4, y: 2, direction: 'down' }],
    }
    const state: GameState = { ...createState(trap, [{ id: 'bot', name: 'Bot', color: '#888' }]), status: 'running' }
    expect(chooseDirection(state, 'bot', 3)).not.toBe('left')
  })
})
