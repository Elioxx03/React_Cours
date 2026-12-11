// Clavier → direction. `event.code` = touche physique : ZQSD (azerty) et WASD (qwerty) partagent les codes.

import type { Direction } from '../../shared/src/engine/types.ts'

export type KeyMap = Readonly<Record<string, Direction>>

export const ARROWS: KeyMap = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }
export const WASD: KeyMap = { KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right' }

/** Appelle `turn` à chaque touche du jeu de touches. Renvoie la fonction qui débranche. */
export function bindKeyboard(turn: (direction: Direction) => void, keys: KeyMap): () => void {
  const onKeyDown = (event: KeyboardEvent): void => {
    const direction = keys[event.code]
    if (direction === undefined) return
    event.preventDefault()
    turn(direction)
  }
  window.addEventListener('keydown', onKeyDown)
  return () => window.removeEventListener('keydown', onKeyDown)
}
