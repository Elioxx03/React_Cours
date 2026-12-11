// Les curseurs des autres, projetés dans le panneau : positions normalisées [0;1] → pixels.
// Le survol de ce panneau publie notre propre position, au plus une fois par image.

import { useRef, type MouseEvent, type ReactNode } from 'react'
import type { Presence } from '../../../../shared/src/protocol.ts'

type Props = {
  readonly players: readonly Presence[]
  readonly you: string | null
  readonly onMove: (x: number, y: number) => void
  readonly children: ReactNode
}

export function Cursors({ players, you, onMove, children }: Props) {
  const pending = useRef<number>(0)

  const move = (event: MouseEvent<HTMLDivElement>): void => {
    const rect = event.currentTarget.getBoundingClientRect()
    const x = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width))
    const y = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height))
    if (pending.current !== 0) return
    pending.current = requestAnimationFrame(() => {
      pending.current = 0
      onMove(x, y)
    })
  }

  return (
    <div className="cursor-area" onMouseMove={move}>
      {children}
      {players
        .filter((p) => p.id !== you && p.cursor !== undefined)
        .map((p) => (
          <span
            key={p.id}
            className="cursor"
            style={{ left: `${(p.cursor?.x ?? 0) * 100}%`, top: `${(p.cursor?.y ?? 0) * 100}%`, color: p.color }}
          >
            ▲ {p.name}
          </span>
        ))}
    </div>
  )
}
