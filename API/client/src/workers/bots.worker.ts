// Le worker : un thread sans DOM qui reçoit un état et renvoie des directions.
// `self` est le worker lui-même ; postMessage sérialise (copie) les données dans les deux sens.

import { chooseAll } from '../../../shared/src/engine/bots.ts'
import type { BotRequest, BotResponse } from './protocol.ts'

self.onmessage = (event: MessageEvent<BotRequest>) => {
  const { state, botIds, depth, tick } = event.data
  const started = performance.now()
  const directions = chooseAll(state, botIds, depth)
  const response: BotResponse = { type: 'chosen', directions, tick, elapsedMs: performance.now() - started }
  self.postMessage(response)
}
