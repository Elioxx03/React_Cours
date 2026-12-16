// Une salle : des membres, un chat, une présence, et une partie dont le serveur fait autorité.
// La partie est le moteur de la S1, exécuté ici à tick fixe : createState + step, rien d'autre.

import { error } from 'node:console'
import { createState, step, withTargets } from '../../shared/src/engine/rules.ts'
import type { Direction, GameState, PlayerSetup  } from '../../shared/src/engine/types.ts'
import type { ClientMessage, Presence, ServerMessage } from '../../shared/src/protocol.ts'
import type { LevelStore } from './levels.ts'

/** Ce qu'une salle a besoin de savoir d'une connexion : lui envoyer du texte. */
export type Outbox = { readonly send: (data: string) => void }

type Member = {
  readonly id: string
  readonly name: string
  readonly color: string
  readonly outbox: Outbox
  ready: boolean
  cursor?: { readonly x: number; readonly y: number }
}

export type RoomOptions = {
  readonly tickMs?: number
  readonly random?: () => number
  readonly now?: () => number
}

/** Marqueur de travail à faire : lève une erreur explicite. À supprimer une fois la méthode écrite. */
function todo(name: string, ..._args: unknown[]): never {
  throw new Error(`TODO : Room.${name} n'est pas encore implémentée`)
}

let nextMemberId = 1

export class Room {
  readonly code: string
  private readonly levels: LevelStore
  private readonly tickMs: number
  private readonly random: () => number
  private readonly now: () => number
  private readonly members = new Map<string, Member>()
  private state: GameState | null = null
  private inputs: Record<string, Direction> = {}
  private timer: ReturnType<typeof setInterval> | null = null

  constructor(code: string, levels: LevelStore, options: RoomOptions = {}) {
    this.code = code
    this.levels = levels
    this.tickMs = options.tickMs ?? 120
    this.random = options.random ?? Math.random
    this.now = options.now ?? Date.now
  }

  get size(): number {
    return this.members.size
  }

  get snapshot(): GameState | null {
    return this.state
  }

  /** Le premier membre entré est l'hôte : lui seul lance la partie. */
  get hostId(): string | undefined {
    return this.members.keys().next().value
  }

  join(name: string, color: string, outbox: Outbox): string {
    const id = `m${nextMemberId++}`
    this.members.set(id, { id, name, color, outbox, ready: false })
    this.sendTo(id, { type: 'welcome', you: id, room: this.code, levels: this.levels.list() })
    this.broadcastPresence()
    if (this.state !== null) this.sendTo(id, { type: 'state', state: this.state })
    return id
  }

  leave(id: string): void {
    if (!this.members.delete(id)) return
    this.broadcastPresence()
    if (this.members.size === 0) this.stopGame()
  }

  /** Point d'entrée de tout message client déjà validé par parseClientMessage. */
  handle(id: string, message: ClientMessage): void {
    const member = this.members.get(id)
    if (member === undefined) return

    switch (message.type) {
      case 'join':
        return // déjà traité par le serveur avant d'arriver ici
      case 'chat':
                this.broadcast({
          type: 'chat',
          line : { from : member.id,   name : member.name,  text : message.text,   at : this.now(),}   })
            return; 
        // ACTIVITÉ S7 : diffuser à tous { type: 'chat', line: { from, name, text, at: this.now() } }
        // Indice : this.broadcast(...) ; le nom est celui du membre, pas du message.
       // return void todo('chat', member, message, this.now)
      case 'ready':
        // ACTIVITÉ S8 : mettre member.ready à jour puis rediffuser la présence
        member.ready = message.ready;
        this.broadcastPresence()
        return; 
      
        case 'cursor':
        member.cursor = {
          x: message.x,
          y: message.y,
        }
         this.broadcastPresence()
        return 

      case 'start':
        // ACTIVITÉ S9 :
        //   - si `id` n'est pas l'hôte (this.hostId) : sendTo(id, { type: 'error', message: "Seul l'hôte peut lancer la partie" })
        //   - si un membre n'est pas prêt : sendTo(id, { type: 'error', message: 'Tout le monde doit être prêt' })
        //   - sinon this.startGame(message.levelFile)
        if (id !== this.hostId){
          this.sendTo(id,{
            type : 'error',
            message : "Seul l'hote peut  lancer la partie"
          })
          return
           }

          if([...this.members.values()].some(member => !member.ready)){
            this.sendTo(id, {
          type : "error",
          message :' Tout le monde doit être pret'
          
            })
            return
            }
            
       

        this.startGame(message.levelFile)
        return 

      case 'turn':
        // ACTIVITÉ S9 : mémoriser la direction demandée pour le prochain tick (this.inputs[id] = ...)
        this.inputs[id] = message.direction;
      
        return 
    }
  }

  /**
   * ACTIVITÉ S9 : lancer une partie.
   *   1. const level = this.levels.get(levelFile) ; si undefined → broadcast error « Niveau inconnu : … »
   *   2. this.stopGame() (au cas où)
   *   3. les PlayerSetup (type à importer depuis shared/src/engine/types.ts) à partir des membres ({ id, name, color })
   *   4. this.state = withTargets({ ...createState(level, setups), status: 'running' }, this.random)
   *   5. this.inputs = {} ; diffuser { type: 'state', state } ; this.timer = setInterval(() => this.tick(), this.tickMs)
   * Le moteur est celui de la S1 : createState et withTargets viennent de shared/src/engine/rules.ts.
   */
 private startGame(levelFile: string): void {
  const level = this.levels.get(levelFile)

  if (level == null) {
    this.broadcast({
      type: 'error',
      message: `Niveau inconnu : ${levelFile}`
    })
    return
  }

  this.stopGame()

  const setups: PlayerSetup[] = [...this.members.values()].map(member => ({
    id: member.id,
    name: member.name,
    color: member.color
  }))

  this.state = withTargets(
  { ...createState(level, setups), status: 'running' },
  this.random
)

this.inputs = {}

this.broadcast({
  type : 'state',
  state : this.state,
})

this.timer = setInterval(() => this.tick(), this.tickMs)

}
  /**
   * ACTIVITÉ S9 : un tick serveur. Mêmes règles que le client solo, mais c'est ici que l'état fait foi.
   *   1. si this.state est null ou n'est pas 'running' : rien
   *   2. this.state = step(this.state, this.inputs, this.random) ; this.inputs = {}
   *   3. diffuser { type: 'state', state }
   *   4. si status === 'over' : diffuser { type: 'over', state }, stopGame(), remettre ready à false pour tous,
   *      rediffuser la présence
   */
  tick(): void {

    if (this.state === null || this.state.status !== 'running') {
    return
  }

  this.state = step(this.state, this.inputs, this.random)

  this.inputs = {}
  
  this.broadcast({
  type : 'state',
  state : this.state,
})

if (this.state.status === 'over'){
  this.broadcast({
  type: 'over',
  state: this.state
})
}
  this.stopGame();

  for (const member of this.members.values()){
    member.ready = false;
  }

  this.broadcastPresence()
}

  private stopGame(): void {
    if (this.timer !== null) clearInterval(this.timer)
    this.timer = null
  }

  private presence(): Presence[] {
    return [...this.members.values()].map(({ id, name, color, ready, cursor }) => ({ id, name, color, ready, cursor }))
  }

  private broadcastPresence(): void {
    this.broadcast({ type: 'presence', players: this.presence() })
  }

  private broadcast(message: ServerMessage): void {
    const data = JSON.stringify(message)
    for (const member of this.members.values()) member.outbox.send(data)
  }

  private sendTo(id: string, message: ServerMessage): void {
    this.members.get(id)?.outbox.send(JSON.stringify(message))
  }
}
