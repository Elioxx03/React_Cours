//IA : Adapte moi la fonction bindKeyBoard + dont de la fonction
 // Clavier → direction. `event.code` = touche physique : ZQSD (azerty) et WASD (qwerty) partagent les codes.

import type { Direction } from '../../shared/src/engine/types.ts'

export type KeyMap = Readonly<Record<string, Direction>>

export const ARROWS: KeyMap = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }
export const WASD: KeyMap = { KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right' }

/** Appelle move à chaque changement de direction ou arrêt. Renvoie la fonction qui débranche. */
export function bindKeyboard(
  move: (direction: Direction | null) => void,
  keys: KeyMap
): () => void {
  const pressed = new Set<string>()

  const onKeyDown = (event: KeyboardEvent): void => {
    const direction = keys[event.code]
    if (direction === undefined) return

    event.preventDefault()

    if (pressed.has(event.code)) return

    pressed.add(event.code)
    move(direction)
  }

  const onKeyUp = (event: KeyboardEvent): void => {
    if (keys[event.code] === undefined) return

    event.preventDefault()
    pressed.delete(event.code)

    const lastKey = [...pressed].at(-1)
    move(lastKey === undefined ? null : keys[lastKey])
  }

  const onBlur = (): void => {
    pressed.clear()
    move(null)
  }

  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
  window.addEventListener('blur', onBlur)

  return () => {
    window.removeEventListener('keydown', onKeyDown)
    window.removeEventListener('keyup', onKeyUp)
    window.removeEventListener('blur', onBlur)
    pressed.clear()
    move(null)
  }
}
