import { describe, expect, it } from 'vitest'
import { LOCAL_PLAYER } from '../../core/actions'
import { applyAction } from '../../core/applyAction'
import type { GameState } from '../../core/gameState'
import { returnAllGear, takeOffUnusableGear } from '../armory'
import { gearPrice, type EquippedGear, type GearId } from '../gear'
import { makeTestAdventurer } from '../../heroes/tests/testAdventurer'
import { firstAdventurer, gameWithAdventurer } from '../../heroes/tests/testGame'
import { subtractMoney, toMoney, type MoneyLike } from '../../economy/money'

const buy = (item: string) => ({ type: 'buyGear', item, player: LOCAL_PLAYER }) as const
const equip = (adventurer: string, item: string) =>
  ({ type: 'equipGear', adventurer, item, player: LOCAL_PLAYER }) as const
const unequip = (adventurer: string, slot: string) =>
  ({ type: 'unequipGear', adventurer, slot, player: LOCAL_PLAYER }) as never

/** Strength 5: enough for the short sword (which needs 3). */
const strongStats = { ...makeTestAdventurer().stats, strength: 5 }

/** Nothing in any slot. */
const noGear: EquippedGear = { weapon: null, armor: null }

/** A game with one strong adventurer (a1) wearing `gear`, some copper and the given items in the stash. */
const gameWith = (stash: GearId[] = [], copper: MoneyLike = 0, gear: EquippedGear = noGear): GameState => {
  return gameWithAdventurer({ stats: strongStats, gear }, { copper: toMoney(copper), stash })
}

describe('buyGear', () => {
  it('takes the price and puts the item in the stash', () => {
    const game = gameWith([], 50_000)
    const after = applyAction(game, buy('short-sword'))
    expect(after.copper).toBe(subtractMoney(50_000, gearPrice('short-sword')))
    expect(after.stash).toEqual(['short-sword'])
  })

  it('adds another copy when one is already in the stash', () => {
    const after = applyAction(gameWith(['short-sword'], 50_000), buy('short-sword'))
    expect(after.stash).toEqual(['short-sword', 'short-sword'])
  })

  it('buys a tiered item at its tier\'s price', () => {
    const price = gearPrice('short-sword@bronze')
    const after = applyAction(gameWith([], price), buy('short-sword@bronze'))
    expect(after.copper).toBe(0n)
    expect(after.stash).toEqual(['short-sword@bronze'])
  })

  // A purchase that can't happen changes nothing.
  it.each([
    ['the player cannot pay', 10, 'short-sword'],
    ['a club is above copper (clubs only come in copper)', 10n ** 30n, 'wooden-club@gold'],
    ['the item does not exist', 50_000, 'laser-sword'],
  ])('does nothing when %s', (_why, copper, item) => {
    const game = gameWith([], copper)
    expect(applyAction(game, buy(item))).toEqual(game)
  })
})

describe('equipGear', () => {
  it('equips a tiered item from the stash when the stats meet its higher needs', () => {
    // Strength 5 meets the short sword in Silver (3 + 2) but not in Gold (3 + 3).
    const silver = applyAction(gameWith(['short-sword@silver']), equip('a1', 'short-sword@silver'))
    expect(firstAdventurer(silver).gear.weapon).toBe('short-sword@silver')
    const gold = gameWith(['short-sword@gold'])
    expect(applyAction(gold, equip('a1', 'short-sword@gold'))).toEqual(gold)
  })

  it('moves the item from the stash onto the adventurer', () => {
    const after = applyAction(gameWith(['short-sword']), equip('a1', 'short-sword'))
    expect(firstAdventurer(after).gear.weapon).toBe('short-sword')
    expect(after.stash).toEqual([])
  })

  it('puts the item it replaces back in the stash', () => {
    const game = gameWith(['short-sword'], 0, { ...noGear, weapon: 'wooden-club' })
    const after = applyAction(game, equip('a1', 'short-sword'))
    expect(firstAdventurer(after).gear.weapon).toBe('short-sword')
    expect(after.stash).toEqual(['wooden-club'])
  })

  it('puts armor in the armor slot', () => {
    const after = applyAction(gameWith(['padded-vest']), equip('a1', 'padded-vest'))
    expect(firstAdventurer(after).gear.armor).toBe('padded-vest')
  })

  // An equip that can't happen changes nothing.
  it.each([
    ['the action names a slot the item does not go in', () => gameWith(['padded-vest']), { ...equip('a1', 'padded-vest'), slot: 'weapon' } as const],
    ['the item is not in the stash', () => gameWith([]), equip('a1', 'short-sword')],
    ['the adventurer does not meet the item’s needs', () => ({ ...gameWith(['short-sword']), adventurers: [makeTestAdventurer()] }), equip('a1', 'short-sword')],
    ['the adventurer is not on the roster', () => gameWith(['short-sword']), equip('nobody', 'short-sword')],
  ])('does nothing when %s', (_why, makeGame, action) => {
    const game = makeGame()
    expect(applyAction(game, action)).toEqual(game)
  })

  it('takes only one copy out of the stash when there are two', () => {
    const after = applyAction(gameWith(['wooden-club', 'wooden-club']), equip('a1', 'wooden-club'))
    expect(after.stash).toEqual(['wooden-club'])
  })
})

describe('unequipGear', () => {
  it('moves the item from the adventurer back to the stash', () => {
    const game = gameWith([], 0, { ...noGear, weapon: 'short-sword' })
    const after = applyAction(game, unequip('a1', 'weapon'))
    expect(firstAdventurer(after).gear.weapon).toBeNull()
    expect(after.stash).toEqual(['short-sword'])
  })

  it('does nothing if the slot is empty or does not exist', () => {
    const empty = gameWith([])
    expect(applyAction(empty, unequip('a1', 'armor'))).toEqual(empty)
    const armed = gameWith([], 0, { ...noGear, weapon: 'short-sword' })
    expect(applyAction(armed, unequip('a1', 'hat'))).toEqual(armed)
  })
})

describe('takeOffUnusableGear', () => {
  it('takes off only the items the adventurer’s stats no longer meet', () => {
    // Strength 1 is too low for the short sword, but the club and the vest need nothing.
    const weakling = makeTestAdventurer({ gear: { weapon: 'short-sword', armor: 'padded-vest' } })
    const game = { ...gameWith(), adventurers: [weakling] }
    const after = takeOffUnusableGear(game, weakling)
    expect(firstAdventurer(after).gear).toEqual({ weapon: null, armor: 'padded-vest' })
    expect(after.stash).toEqual(['short-sword'])
  })

  it('gives back the very same state when everything is still usable', () => {
    const game = gameWith([], 0, { ...noGear, weapon: 'short-sword' })
    expect(takeOffUnusableGear(game, firstAdventurer(game))).toBe(game)
  })
})

describe('returnAllGear', () => {
  it('empties both slots into the stash in slot order', () => {
    const gear: EquippedGear = { weapon: 'short-sword', armor: 'padded-vest' }
    const game = gameWith(['dagger'], 0, gear)
    const after = returnAllGear(game, firstAdventurer(game))
    expect(firstAdventurer(after).gear).toEqual(noGear)
    expect(after.stash).toEqual(['dagger', 'short-sword', 'padded-vest'])
  })
})

describe('dismissing an adventurer', () => {
  it('puts their gear back in the stash', () => {
    const game = gameWith([], 0, { ...noGear, weapon: 'short-sword', armor: 'padded-vest' })
    const after = applyAction(game, { type: 'dismissAdventurer', adventurer: 'a1', player: LOCAL_PLAYER })
    expect(after.adventurers).toEqual([])
    expect(after.stash).toEqual(['short-sword', 'padded-vest'])
  })
})
