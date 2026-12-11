// Les niveaux côté serveur : lus une fois au démarrage depuis shared/levels, validés.

import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Level } from '../../shared/src/engine/types.ts'
import { isLevel, type LevelEntry } from '../../shared/src/levels.ts'

export type LevelStore = {
  readonly list: () => readonly LevelEntry[]
  readonly get: (file: string) => Level | undefined
}

export function loadLevels(directory: string): LevelStore {
  const levels = new Map<string, Level>()
  for (const file of readdirSync(directory).filter((f) => f.endsWith('.json') && f !== 'index.json')) {
    const data: unknown = JSON.parse(readFileSync(join(directory, file), 'utf8'))
    if (isLevel(data)) levels.set(file, data)
    else console.warn(`Niveau ignoré (format invalide) : ${file}`)
  }
  return {
    list: () => [...levels].map(([file, level]) => ({ file, name: level.name })),
    get: (file) => levels.get(file),
  }
}

/** Un magasin en mémoire, pour les tests. */
export function levelStoreFrom(entries: Readonly<Record<string, Level>>): LevelStore {
  return {
    list: () => Object.entries(entries).map(([file, level]) => ({ file, name: level.name })),
    get: (file) => entries[file],
  }
}
