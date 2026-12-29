/**
 * Buying items at the Bazaar (items/bazaar.ts), and giving them to heroes and taking them
 * back in the Barracks (items/inventory.ts).
 */
import { describe, expect, it } from 'vitest'
import { applyAction } from '../../core/applyAction'
import type { GameState } from '../../core/gameState'
import { firstAdventurer, gameWithAdventurer, testAction } from '../../heroes/tests/testGame'
import type { Adventurer } from '../../heroes/adventurers'
import { itemPrice, type ItemBag } from '../items'
import { carryingCount, itemCounts, whyCantChangeItems } from '../inventory'

const buy = (item: string) => testAction('buyItem', { item })
const give = (item: string) => testAction('giveItem', { item })
const takeBack = (item: string) => testAction('takeItem', { item })

/** A game with hero a1 carrying `items`, these items spare in the stash, and some money. */
const gameWith = (itemStash: ItemBag = {}, items: ItemBag = {}, copper = 0n, hero: Partial<Adventurer> = {}): GameState => {
  return gameWithAdventurer({ ...hero, items }, { itemStash, copper })
}

describe('buyItem', () => {
  it('pays the item’s price (a potion is 1 gold) and puts it in the item stash', () => {
    const after = applyAction(gameWith({ potion: 1 }, {}, itemPrice('potion') + 7n), buy('potion'))
    expect(after.copper).toBe(7n)
    expect(after.itemStash).toEqual({ potion: 2 })
  })

  it('does nothing when the player can’t pay or the item is made up', () => {
    const poor = gameWith({}, {}, itemPrice('potion') - 1n)
    expect(applyAction(poor, buy('potion'))).toBe(poor)
    const rich = gameWith({}, {}, itemPrice('potion'))
    expect(applyAction(rich, buy('elixir'))).toBe(rich)
  })
})

describe('giveItem and takeItem', () => {
  it('moves one item from the stash to the hero, with no limit on how many they carry', () => {
    let game = gameWith({ potion: 30 }, { potion: 20 })
    game = applyAction(game, give('potion'))
    expect(firstAdventurer(game).items).toEqual({ potion: 21 })
    expect(game.itemStash).toEqual({ potion: 29 })
  })

  it('takes one back from the hero to the stash', () => {
    const game = applyAction(gameWith({}, { potion: 1 }), takeBack('potion'))
    expect(firstAdventurer(game).items).toEqual({})
    expect(game.itemStash).toEqual({ potion: 1 })
  })

  it('does nothing with none spare to give, none carried to take back, a made-up item or hero', () => {
    const empty = gameWith()
    expect(applyAction(empty, give('potion'))).toBe(empty)
    expect(applyAction(empty, takeBack('potion'))).toBe(empty)
    const stocked = gameWith({ potion: 1 })
    expect(applyAction(stocked, give('elixir'))).toBe(stocked)
    expect(applyAction(stocked, { ...give('potion'), adventurer: 'a9' } as never)).toBe(stocked)
  })

  it('refuses while the hero is away on a quest or at sea (they aren’t here to hand things to)', () => {
    const base = gameWith({ potion: 1 }, { potion: 1 })
    const onQuest = { ...base, activeQuest: { party: ['a1'] } } as unknown as GameState
    expect(applyAction(onQuest, give('potion'))).toBe(onQuest)
    expect(applyAction(onQuest, takeBack('potion'))).toBe(onQuest)
    expect(whyCantChangeItems(onQuest, firstAdventurer(onQuest))).toBe('Away on a quest')
    const ship = { id: 's1', kind: 'escort', crew: 1, riflemen: 1, name: 'Gull', captain: 'a1' }
    const atSea = { ...base, port: { ...base.port, trips: [{ id: 't1', ships: [ship] }] } } as unknown as GameState
    expect(applyAction(atSea, give('potion'))).toBe(atSea)
    expect(whyCantChangeItems(atSea, firstAdventurer(atSea))).toBe('At sea, captaining a ship')
    expect(whyCantChangeItems(base, firstAdventurer(base))).toBeNull()
  })
})

describe('counting items', () => {
  it('counts the spare ones and the ones heroes carry', () => {
    const game = { ...gameWith({ potion: 2 }, { potion: 3 }) }
    expect(itemCounts(game, 'potion')).toEqual({ spare: 2, carried: 3 })
    expect(carryingCount(firstAdventurer(game), 'potion')).toBe(3)
  })
})
