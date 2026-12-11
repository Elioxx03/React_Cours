import { describe, expect, it } from 'vitest'
import { parseClientMessage, parseServerMessage } from './protocol.ts'

describe('parseClientMessage', () => {
  it('accepte un join valide et nettoie le pseudo', () => {
    expect(parseClientMessage('{"type":"join","room":"abc","name":"  Ada ","color":"#ff0000"}')).toEqual({
      type: 'join',
      room: 'abc',
      name: 'Ada',
      color: '#ff0000',
    })
  })
  it('refuse un JSON cassé, un type inconnu, une direction inventée', () => {
    expect(parseClientMessage('{oops')).toBeNull()
    expect(parseClientMessage('{"type":"hack"}')).toBeNull()
    expect(parseClientMessage('{"type":"turn","direction":"north"}')).toBeNull()
  })
  it('refuse un code de salle hors format et un pseudo vide', () => {
    expect(parseClientMessage('{"type":"join","room":"A B","name":"x","color":"#000000"}')).toBeNull()
    expect(parseClientMessage('{"type":"join","room":"ok","name":"   ","color":"#000000"}')).toBeNull()
  })
  it('borne le curseur dans [0;1]', () => {
    expect(parseClientMessage('{"type":"cursor","x":0.5,"y":0.25}')).toEqual({ type: 'cursor', x: 0.5, y: 0.25 })
    expect(parseClientMessage('{"type":"cursor","x":2,"y":0}')).toBeNull()
  })
})

describe('parseServerMessage', () => {
  it('accepte presence et chat', () => {
    expect(parseServerMessage('{"type":"presence","players":[{"id":"a","name":"A","color":"#fff","ready":false}]}')).not.toBeNull()
    expect(parseServerMessage('{"type":"chat","line":{"from":"a","name":"A","text":"salut","at":1}}')).not.toBeNull()
  })
  it('refuse un état sans joueurs', () => {
    expect(parseServerMessage('{"type":"state","state":{}}')).toBeNull()
  })
})
