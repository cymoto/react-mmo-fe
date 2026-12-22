import { describe, expect, it } from 'vitest'
import { LOCAL_PLAYER } from '../../core/actions'
import type { Adventurer } from '../adventurers'
import { applyAction } from '../../core/applyAction'
import { createNewGame, type GameState } from '../../core/gameState'
import { attributePointPrice, FIRST_ATTRIBUTE_POINT_PRICE, respecPrice, RESPEC_PRICE_PER_LEVEL } from '../temple'
import { makeTestAdventurer } from './testAdventurer'

/** A game with one adventurer (a1) and some copper. */
function gameWith(adventurer: Partial<Adventurer>, copper = 0): GameState {
  return { ...createNewGame(0), copper, adventurers: [makeTestAdventurer(adventurer)] }
}
const first = (game: GameState) => game.adventurers[0]
const act = (type: string, extra: object = {}) => ({ type, adventurer: 'a1', player: LOCAL_PLAYER, ...extra }) as never

describe('attributePointPrice', () => {
  it('starts at the first price and goes up 50% each time', () => {
    expect(attributePointPrice(makeTestAdventurer())).toBe(FIRST_ATTRIBUTE_POINT_PRICE)
    expect(attributePointPrice(makeTestAdventurer({ blessingsBought: 1 }))).toBe(FIRST_ATTRIBUTE_POINT_PRICE * 1.5)
    expect(attributePointPrice(makeTestAdventurer({ blessingsBought: 2 }))).toBe(FIRST_ATTRIBUTE_POINT_PRICE * 2.25)
  })
})

describe('buyAttributePoint', () => {
  it('takes the price and gives one attribute point', () => {
    const after = applyAction(gameWith({}, 10_000), act('buyAttributePoint'))
    expect(after.copper).toBe(10_000 - FIRST_ATTRIBUTE_POINT_PRICE)
    expect(first(after).attributePoints).toBe(1)
    expect(first(after).blessingsBought).toBe(1)
  })

  it('does nothing if the player cannot pay', () => {
    const game = gameWith({}, 10)
    expect(applyAction(game, act('buyAttributePoint'))).toEqual(game)
  })
})

describe('spendAttributePoint', () => {
  it('raises the stat by 1 and uses up the point', () => {
    const after = applyAction(gameWith({ attributePoints: 2 }), act('spendAttributePoint', { stat: 'wisdom' }))
    expect(first(after).stats.wisdom).toBe(2)
    expect(first(after).attributePoints).toBe(1)
  })

  it('does nothing without a point to spend', () => {
    const game = gameWith({})
    expect(applyAction(game, act('spendAttributePoint', { stat: 'wisdom' }))).toEqual(game)
  })

  it('does nothing for a stat that does not exist', () => {
    const game = gameWith({ attributePoints: 1 })
    expect(applyAction(game, act('spendAttributePoint', { stat: 'luck' }))).toEqual(game)
  })
})

describe('chooseDeity', () => {
  const faithful = { ...makeTestAdventurer().stats, faith: 5 }

  it('lets an adventurer with no deity pick one and keep their Faith', () => {
    const after = applyAction(gameWith({ stats: faithful }), act('chooseDeity', { deity: 'sun' }))
    expect(first(after).deity).toBe('sun')
    expect(first(after).stats.faith).toBe(5)
  })

  it('drops Faith to 0 when switching to another deity, for good', () => {
    const game = gameWith({ stats: faithful, startingStats: faithful, deity: 'sun' })
    const after = applyAction(game, act('chooseDeity', { deity: 'moon' }))
    expect(first(after).deity).toBe('moon')
    expect(first(after).stats.faith).toBe(0)
    // A respec can't bring the old Faith back.
    expect(first(after).startingStats.faith).toBe(0)
  })

  it('does nothing when picking the deity they already have', () => {
    const game = gameWith({ stats: faithful, deity: 'sun' })
    expect(applyAction(game, act('chooseDeity', { deity: 'sun' }))).toEqual(game)
  })

  it('does nothing for a deity that does not exist', () => {
    const game = gameWith({})
    expect(applyAction(game, act('chooseDeity', { deity: 'nobody' }))).toEqual(game)
  })

  it('takes off gear that needs Faith the adventurer no longer has', () => {
    const stats = { ...faithful, strength: 2 }
    const game = gameWith({ stats, startingStats: stats, deity: 'sun', gear: { weapon: 'holy-mace', armor: null } })
    const after = applyAction(game, act('chooseDeity', { deity: 'moon' }))
    expect(first(after).gear.weapon).toBeNull()
    expect(after.stash).toEqual(['holy-mace'])
  })
})

describe('respec', () => {
  const starting = makeTestAdventurer().stats
  const raised = { ...starting, strength: 4, wisdom: 3 } // 5 points added on top of the starting stats

  it('costs a set price per level', () => {
    expect(respecPrice(makeTestAdventurer({ level: 3 }))).toBe(3 * RESPEC_PRICE_PER_LEVEL)
  })

  it('puts stats back to where they started and gives back the points', () => {
    const game = gameWith({ stats: raised, startingStats: starting, attributePoints: 1 }, 10_000)
    const after = applyAction(game, act('respec'))
    expect(first(after).stats).toEqual(starting)
    expect(first(after).attributePoints).toBe(6)
    expect(after.copper).toBe(10_000 - RESPEC_PRICE_PER_LEVEL)
  })

  it('does nothing when no points were added yet', () => {
    const game = gameWith({}, 10_000)
    expect(applyAction(game, act('respec'))).toEqual(game)
  })

  it('does nothing if the player cannot pay', () => {
    const game = gameWith({ stats: raised, startingStats: starting }, 10)
    expect(applyAction(game, act('respec'))).toEqual(game)
  })

  it('takes off gear the adventurer can no longer use', () => {
    const game = gameWith({ stats: raised, startingStats: starting, gear: { weapon: 'short-sword', armor: null } }, 10_000)
    const after = applyAction(game, act('respec'))
    expect(first(after).gear.weapon).toBeNull()
    expect(after.stash).toEqual(['short-sword'])
  })
})
