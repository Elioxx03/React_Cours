// Les messages entre la page et le worker des bots : même patron que le protocole réseau.

import type { Direction, GameState } from '../../../shared/src/engine/types.ts'

export type BotRequest = { readonly type: 'choose'; readonly state: GameState; readonly botIds: readonly string[]; readonly depth: number; readonly tick: number }
export type BotResponse = { readonly type: 'chosen'; readonly directions: Readonly<Record<string, Direction>>; readonly tick: number; readonly elapsedMs: number }
