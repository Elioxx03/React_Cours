import { describe, expect, it } from 'vitest'
import type { Level } from '../../shared/src/engine/types.ts'
import { parseServerMessage, type ServerMessage } from '../../shared/src/protocol.ts'
import { levelStoreFrom } from './levels.ts'
import { Room } from './room.ts'

const level: Level = {
  name: 'Test',
  width: 8,
  height: 6,
  walls: [],
  spawns: [
    { x: 1, y: 1, direction: 'right' },
    { x: 6, y: 4, direction: 'left' },
  ],
}

/** Une boîte aux lettres factice : on garde tout ce que la salle envoie. */
function outbox() {
  const received: ServerMessage[] = []
  return {
    received,
    send: (data: string) => {
      const message = parseServerMessage(data)
      if (message === null) throw new Error(`Message serveur invalide : ${data}`)
      received.push(message)
    },
    last: (type: ServerMessage['type']) => received.filter((m) => m.type === type).at(-1),
  }
}

function room() {
  return new Room('test', levelStoreFrom({ 'test.json': level }), { random: () => 0.5, now: () => 42 })
}

describe('Room · présence', () => {
  it('accueille, présente tout le monde, et retire au départ', () => {
    const r = room()
    const a = outbox()
    const b = outbox()
    const idA = r.join('Ada', '#ff0000', a)
    r.join('Bob', '#00ff00', b)
    expect(a.received[0]).toMatchObject({ type: 'welcome', you: idA, room: 'test' })
    expect(b.last('presence')).toMatchObject({ players: [{ name: 'Ada' }, { name: 'Bob' }] })
    r.leave(idA)
    expect(b.last('presence')).toMatchObject({ players: [{ name: 'Bob' }] })
    expect(r.hostId).not.toBe(idA)
  })

  it('diffuse le chat avec le nom de l\'auteur', () => {
    const r = room()
    const a = outbox()
    const b = outbox()
    const idA = r.join('Ada', '#ff0000', a)
    r.join('Bob', '#00ff00', b)
    r.handle(idA, { type: 'chat', text: 'salut' })
    expect(b.last('chat')).toEqual({ type: 'chat', line: { from: idA, name: 'Ada', text: 'salut', at: 42 } })
  })

  it('met à jour prêt et curseur dans la présence', () => {
    const r = room()
    const a = outbox()
    const idA = r.join('Ada', '#ff0000', a)
    r.handle(idA, { type: 'ready', ready: true })
    r.handle(idA, { type: 'cursor', x: 0.5, y: 0.5 })
    expect(a.last('presence')).toMatchObject({ players: [{ ready: true, cursor: { x: 0.5, y: 0.5 } }] })
  })
})

describe('Room · partie', () => {
  it('refuse le lancement par un non-hôte ou si quelqu\'un n\'est pas prêt', () => {
    const r = room()
    const a = outbox()
    const b = outbox()
    const idA = r.join('Ada', '#ff0000', a)
    const idB = r.join('Bob', '#00ff00', b)
    r.handle(idB, { type: 'start', levelFile: 'test.json' })
    expect(b.last('error')).toMatchObject({ message: expect.stringContaining('hôte') })
    r.handle(idA, { type: 'start', levelFile: 'test.json' })
    expect(a.last('error')).toMatchObject({ message: expect.stringContaining('prêt') })
    expect(r.snapshot).toBeNull()
  })

  it('lance la partie avec le moteur partagé et diffuse l\'état à chaque tick', () => {
    const r = room()
    const a = outbox()
    const b = outbox()
    const idA = r.join('Ada', '#ff0000', a)
    const idB = r.join('Bob', '#00ff00', b)
    r.handle(idA, { type: 'ready', ready: true })
    r.handle(idB, { type: 'ready', ready: true })
    r.handle(idA, { type: 'start', levelFile: 'test.json' })

    const first = r.snapshot
    expect(first).not.toBeNull()
    expect(first?.status).toBe('running')
    expect(first?.players.map((p) => p.id)).toEqual([idA, idB])
    expect(b.last('state')?.type).toBe('state')

    r.handle(idA, { type: 'turn', direction: 'down' })
    r.tick()
    const next = r.snapshot
    expect(next?.tick).toBe(1)
    expect(next?.players[0].trail[0]).toEqual({ x: 1, y: 2 }) // Ada a tourné vers le bas
    expect(next?.players[1].trail[0]).toEqual({ x: 5, y: 4 }) // Bob continue tout droit
    expect(a.last('state')).toMatchObject({ state: { tick: 1 } })
  })

  it('termine la partie quand tout le monde est mort et remet « prêt » à zéro', () => {
    const r = room()
    const a = outbox()
    const idA = r.join('Ada', '#ff0000', a)
    r.handle(idA, { type: 'ready', ready: true })
    r.handle(idA, { type: 'start', levelFile: 'test.json' })
    for (let i = 0; i < 20; i++) r.tick()
    expect(a.last('over')?.type).toBe('over')
    expect(r.snapshot?.status).toBe('over')
    expect(a.last('presence')).toMatchObject({ players: [{ ready: false }] })
  })
})
