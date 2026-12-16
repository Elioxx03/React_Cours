// Validation d'un niveau reçu de l'extérieur (fichier JSON, réseau) : `unknown` → `Level`.
// Partagé : le serveur valide les fichiers au démarrage, le client valide ce qu'il télécharge.

import type { Direction, Level, Point, Spawn } from './engine/types.ts'

export type LevelEntry = { readonly file: string; readonly name: string }

const DIRECTIONS: readonly string[] = ['up', 'down', 'left', 'right'] satisfies readonly Direction[]

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export function isPoint(value: unknown): value is Point {
  return isRecord(value) && typeof value.x === 'number' && typeof value.y === 'number'
}

export function isDirection(value: unknown): value is Direction {
  return typeof value === 'string' && DIRECTIONS.includes(value)
}

function isSpawn(value: unknown): value is Spawn {
  return isRecord(value) && isDirection(value.direction) && isPoint(value)
}

export function isLevelEntry(value: unknown): value is LevelEntry {
  return isRecord(value) && typeof value.file === 'string' && typeof value.name === 'string'
}

export function isLevel(value: unknown): value is Level {
  return (
    isRecord(value) &&
    typeof value.name === 'string' &&
    typeof value.width === 'number' &&
    typeof value.height === 'number' &&
    Array.isArray(value.walls) &&
    value.walls.every(isPoint) &&
    Array.isArray(value.spawns) &&
    value.spawns.length > 0 &&
    value.spawns.every(isSpawn)
  )
}
