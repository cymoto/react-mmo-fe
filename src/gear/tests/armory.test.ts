import { describe, expect, it } from 'vitest'
import { LOCAL_PLAYER } from '../../core/actions'
import { applyAction } from '../../core/applyAction'
import { createNewGame, type GameState } from '../../core/gameState'
import { gearPrice, type GearId } from '../gear'
import { makeTestAdventurer } from '../../heroes/tests/testAdventurer'

const buy = (item: string) => ({ type: 'buyGear', item, player: LOCAL_PLAYER }) as const
const equip = (adventurer: string, item: string) =>
  ({ type: 'equipGear', adventurer, item, player: LOCAL_PLAYER }) as const
const unequip = (adventurer: string, slot: 'weapon' | 'armor') =>
  ({ type: 'unequipGear', adventurer, slot, player: LOCAL_PLAYER }) as const

const strongStats = { ...makeTestAdventurer().stats, strength: 5 }

/** A game with one adventurer (a1), some copper and the given items in the stash. */
function gameWith(stash: GearId[] = [], copper = 0): GameState {
  return { ...createNewGame(0), copper, adventurers: [makeTestAdventurer({ stats: strongStats })], stash }
}

describe('buyGear', () => {
  it('takes the price and puts the item in the stash', () => {
    const game = gameWith([], 5_000)
    const after = applyAction(game, buy('short-sword'))
    expect(after.copper).toBe(5_000 - gearPrice('short-sword'))
    expect(after.stash).toEqual(['short-sword'])
  })

  it('does nothing if the player cannot pay', () => {
    const game = gameWith([], 10)
    expect(applyAction(game, buy('short-sword'))).toEqual(game)
  })

  it('does nothing for an item that does not exist', () => {
    const game = gameWith([], 5_000)
    expect(applyAction(game, buy('laser-sword'))).toEqual(game)
  })
})

describe('equipGear', () => {
  it('moves the item from the stash onto the adventurer', () => {
    const after = applyAction(gameWith(['short-sword']), equip('a1', 'short-sword'))
    expect(after.adventurers[0].gear.weapon).toBe('short-sword')
    expect(after.stash).toEqual([])
  })

  it('puts the item it replaces back in the stash', () => {
    const game = gameWith(['short-sword'])
    game.adventurers[0] = { ...game.adventurers[0], gear: { weapon: 'wooden-club', armor: null } }
    const after = applyAction(game, equip('a1', 'short-sword'))
    expect(after.adventurers[0].gear.weapon).toBe('short-sword')
    expect(after.stash).toEqual(['wooden-club'])
  })

  it('puts armor in the armor slot', () => {
    const after = applyAction(gameWith(['padded-vest']), equip('a1', 'padded-vest'))
    expect(after.adventurers[0].gear.armor).toBe('padded-vest')
  })

  it('does nothing if the item is not in the stash', () => {
    const game = gameWith([])
    expect(applyAction(game, equip('a1', 'short-sword'))).toEqual(game)
  })

  it('does nothing if the adventurer does not meet the item’s needs', () => {
    const game = { ...gameWith(['short-sword']), adventurers: [makeTestAdventurer()] }
    expect(applyAction(game, equip('a1', 'short-sword'))).toEqual(game)
  })

  it('does nothing for an adventurer who is not on the roster', () => {
    const game = gameWith(['short-sword'])
    expect(applyAction(game, equip('nobody', 'short-sword'))).toEqual(game)
  })

  it('takes only one copy out of the stash when there are two', () => {
    const after = applyAction(gameWith(['wooden-club', 'wooden-club']), equip('a1', 'wooden-club'))
    expect(after.stash).toEqual(['wooden-club'])
  })
})

describe('unequipGear', () => {
  it('moves the item from the adventurer back to the stash', () => {
    const game = gameWith([])
    game.adventurers[0] = { ...game.adventurers[0], gear: { weapon: 'short-sword', armor: null } }
    const after = applyAction(game, unequip('a1', 'weapon'))
    expect(after.adventurers[0].gear.weapon).toBeNull()
    expect(after.stash).toEqual(['short-sword'])
  })

  it('does nothing if the slot is empty', () => {
    const game = gameWith([])
    expect(applyAction(game, unequip('a1', 'armor'))).toEqual(game)
  })
})

describe('dismissing an adventurer', () => {
  it('puts their gear back in the stash', () => {
    const game = gameWith([])
    game.adventurers[0] = { ...game.adventurers[0], gear: { weapon: 'short-sword', armor: 'padded-vest' } }
    const after = applyAction(game, { type: 'dismissAdventurer', adventurer: 'a1', player: LOCAL_PLAYER })
    expect(after.adventurers).toEqual([])
    expect(after.stash).toEqual(['short-sword', 'padded-vest'])
  })
})
