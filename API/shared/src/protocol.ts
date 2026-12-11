// Le protocole : ce que le client peut envoyer, ce que le serveur peut envoyer.
// Des unions discriminées sur `type`, et des gardes pour ce qui arrive du réseau.
//
// Règle : un message reçu est `unknown` tant qu'il n'est pas passé par parseClientMessage /
// parseServerMessage. Jamais `JSON.parse(x) as Message`.

import type { Direction, GameState } from './engine/types.ts'
import { isDirection, isLevelEntry, isRecord, type LevelEntry } from './levels.ts'

/** Un joueur tel que la salle le présente à tous. */
export type Presence = {
  readonly id: string
  readonly name: string
  readonly color: string
  readonly ready: boolean
  readonly cursor?: { readonly x: number; readonly y: number }
  readonly position?: GeoPosition
}

/** Une position géographique partagée : latitude, longitude, précision en mètres. */
export type GeoPosition = { readonly lat: number; readonly lon: number; readonly accuracy: number }

// ----- Client → serveur -----------------------------------------------------------------------

export type ClientMessage =
  | { readonly type: 'join'; readonly room: string; readonly name: string; readonly color: string }
  | { readonly type: 'chat'; readonly text: string }
  | { readonly type: 'ready'; readonly ready: boolean }
  | { readonly type: 'cursor'; readonly x: number; readonly y: number }
  | { readonly type: 'start'; readonly levelFile: string }
  | { readonly type: 'turn'; readonly direction: Direction }
  | { readonly type: 'position'; readonly position: GeoPosition }

const ROOM_CODE = /^[a-z0-9-]{1,16}$/
const COLOR = /^#[0-9a-f]{6}$/i

/** Valide strictement : c'est l'entrée du serveur, on ne fait confiance à rien. */
export function parseClientMessage(raw: string): ClientMessage | null {
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return null
  }
  if (!isRecord(data) || typeof data.type !== 'string') return null

  switch (data.type) {
    case 'join':
      return typeof data.room === 'string' &&
        ROOM_CODE.test(data.room) &&
        typeof data.name === 'string' &&
        data.name.trim().length > 0 &&
        data.name.length <= 16 &&
        typeof data.color === 'string' &&
        COLOR.test(data.color)
        ? { type: 'join', room: data.room, name: data.name.trim(), color: data.color }
        : null
    case 'chat':
      return typeof data.text === 'string' && data.text.trim().length > 0 && data.text.length <= 200
        ? { type: 'chat', text: data.text.trim() }
        : null
    case 'ready':
      return typeof data.ready === 'boolean' ? { type: 'ready', ready: data.ready } : null
    case 'cursor':
      return typeof data.x === 'number' && typeof data.y === 'number' && data.x >= 0 && data.x <= 1 && data.y >= 0 && data.y <= 1
        ? { type: 'cursor', x: data.x, y: data.y }
        : null
    case 'start':
      return typeof data.levelFile === 'string' ? { type: 'start', levelFile: data.levelFile } : null
    case 'turn':
      return isDirection(data.direction) ? { type: 'turn', direction: data.direction } : null
    case 'position':
      return isGeoPosition(data.position) ? { type: 'position', position: data.position } : null
    default:
      return null
  }
}

export function isGeoPosition(value: unknown): value is GeoPosition {
  return (
    isRecord(value) &&
    typeof value.lat === 'number' &&
    value.lat >= -90 &&
    value.lat <= 90 &&
    typeof value.lon === 'number' &&
    value.lon >= -180 &&
    value.lon <= 180 &&
    typeof value.accuracy === 'number' &&
    value.accuracy >= 0
  )
}

// ----- Serveur → client -----------------------------------------------------------------------

export type ChatLine = { readonly from: string; readonly name: string; readonly text: string; readonly at: number }

export type ServerMessage =
  | { readonly type: 'welcome'; readonly you: string; readonly room: string; readonly levels: readonly LevelEntry[] }
  | { readonly type: 'presence'; readonly players: readonly Presence[] }
  | { readonly type: 'chat'; readonly line: ChatLine }
  | { readonly type: 'state'; readonly state: GameState }
  | { readonly type: 'over'; readonly state: GameState }
  | { readonly type: 'error'; readonly message: string }

function isPresence(value: unknown): value is Presence {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.color === 'string' &&
    typeof value.ready === 'boolean'
  )
}

/**
 * Le serveur est de confiance : on vérifie la forme générale de chaque message, pas chaque
 * case de la grille. Assez pour que le client ne plante pas sur un message inattendu.
 */
export function parseServerMessage(raw: string): ServerMessage | null {
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return null
  }
  if (!isRecord(data) || typeof data.type !== 'string') return null

  switch (data.type) {
    case 'welcome':
      return typeof data.you === 'string' && typeof data.room === 'string' && Array.isArray(data.levels) && data.levels.every(isLevelEntry)
        ? { type: 'welcome', you: data.you, room: data.room, levels: data.levels }
        : null
    case 'presence':
      return Array.isArray(data.players) && data.players.every(isPresence) ? { type: 'presence', players: data.players } : null
    case 'chat': {
      const line = data.line
      return isRecord(line) &&
        typeof line.from === 'string' &&
        typeof line.name === 'string' &&
        typeof line.text === 'string' &&
        typeof line.at === 'number'
        ? { type: 'chat', line: { from: line.from, name: line.name, text: line.text, at: line.at } }
        : null
    }
    case 'state':
    case 'over':
      return isRecord(data.state) && Array.isArray(data.state.players) && isRecord(data.state.level)
        ? { type: data.type, state: data.state as unknown as GameState }
        : null
    case 'error':
      return typeof data.message === 'string' ? { type: 'error', message: data.message } : null
    default:
      return null
  }
}
