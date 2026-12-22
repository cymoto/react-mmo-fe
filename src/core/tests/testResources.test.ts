import { describe, expect, it } from 'vitest'
import { LOCAL_PLAYER } from '../actions'
import { applyAction } from '../applyAction'
import { createNewGame } from '../gameState'
import { COPPER_PER_GOLD } from '../testResources'

describe('the +100 test button', () => {
  it('adds 100 of every supply and 100 gold', () => {
    const game = createNewGame(1000)
    const after = applyAction(game, { type: 'addTestResources', player: LOCAL_PLAYER })
    expect(COPPER_PER_GOLD).toBe(1_000_000)
    expect(after.copper).toBe(game.copper + 100 * COPPER_PER_GOLD)
    expect(after.map.supplies).toEqual({
      gunpowder: game.map.supplies.gunpowder + 100,
      arrows: game.map.supplies.arrows + 100,
      reverence: game.map.supplies.reverence + 100,
      crystals: game.map.supplies.crystals + 100,
    })
  })
})
