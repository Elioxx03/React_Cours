// Chargement des niveaux (mode solo) : fetch + JSON + validation partagée avec le serveur.

import type { Level } from '../../shared/src/engine/types.ts'
import { isLevel, isLevelEntry, type LevelEntry } from '../../shared/src/levels.ts'

export type { LevelEntry }
export { isLevel }

const BASE = `${import.meta.env.BASE_URL}levels/`

export async function loadLevelIndex(): Promise<LevelEntry[]> {
  const response = await fetch(`${BASE}index.json`)
  if (!response.ok) throw new Error(`Index des niveaux : HTTP ${response.status}`)
  const data: unknown = await response.json()
  if (!Array.isArray(data) || !data.every(isLevelEntry)) throw new Error('Index des niveaux invalide')
  return data
}

export async function loadLevel(file: string): Promise<Level> {
  const response = await fetch(`${BASE}${file}`)
  if (!response.ok) throw new Error(`Niveau ${file} : HTTP ${response.status}`)
  const data: unknown = await response.json()
  if (!isLevel(data)) throw new Error(`Niveau ${file} : format invalide`)
  return data
}
