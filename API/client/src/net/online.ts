// L'état du mode en ligne : ce que le serveur nous a dit, réduit message par message.
// Même idée que la session solo, mais les actions sont les messages du serveur.

import type { GameState } from '../../../shared/src/engine/types.ts'
import type { LevelEntry } from '../../../shared/src/levels.ts'
import type { ChatLine, Presence, ServerMessage } from '../../../shared/src/protocol.ts'

export type Online = {
  readonly you: string | null
  readonly room: string | null
  readonly levels: readonly LevelEntry[]
  readonly players: readonly Presence[]
  readonly chat: readonly ChatLine[]
  readonly state: GameState | null
  readonly phase: 'lobby' | 'playing' | 'over'
  readonly error: string | null
}

export const initialOnline: Online = {
  you: null,
  room: null,
  levels: [],
  players: [],
  chat: [],
  state: null,
  phase: 'lobby',
  error: null,
}

export type OnlineAction = ServerMessage | { readonly type: 'backToLobby' } | { readonly type: 'dismissError' }

const CHAT_LIMIT = 50

export function onlineReducer(online: Online, action: OnlineAction): Online {
  switch (action.type) {
    case 'welcome':
      return { ...online, you: action.you, room: action.room, levels: action.levels, error: null }
    case 'presence':
      return { ...online, players: action.players }
    case 'chat':
      return { ...online, chat: [...online.chat, action.line].slice(-CHAT_LIMIT) }
    case 'state':
      return { ...online, state: action.state, phase: action.state.status === 'over' ? 'over' : 'playing' }
    case 'over':
      return { ...online, state: action.state, phase: 'over' }
    case 'error':
      return { ...online, error: action.message }
    case 'backToLobby':
      return { ...online, state: null, phase: 'lobby' }
    case 'dismissError':
      return { ...online, error: null }
  }
}
