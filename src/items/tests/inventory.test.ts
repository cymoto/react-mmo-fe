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
import { whyCantBuy } from '../bazaar'
import { moneyOf } from '../../economy/money'
import { withScoutingParty } from '../../quests/expeditions/scouting/tests/testScouting'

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

describe('buying an item that also costs a supply', () => {
  /** A game with 1 gold and these kingdom supplies. */
  const withSupplies = (reverence: number, crystals: number): GameState => {
    const game = gameWith({}, {}, moneyOf(1, 'gold'))
    return { ...game, map: { ...game.map, supplies: { ...game.map.supplies, reverence, crystals } } }
  }

  it('holy water takes 1 gold and 10 reverence from the kingdom’s supplies (n)', () => {
    const after = applyAction(withSupplies(12, 0), buy('holyWater'))
    expect(after.copper).toBe(0n)
    expect(after.map.supplies.reverence).toBe(2)
    expect(after.itemStash).toEqual({ holyWater: 1 })
  })

  it('a mana potion takes 1 gold and 10 magic crystals (n)', () => {
    const after = applyAction(withSupplies(0, 10), buy('manaPotion'))
    expect(after.copper).toBe(0n)
    expect(after.map.supplies.crystals).toBe(0)
    expect(after.itemStash).toEqual({ manaPotion: 1 })
  })

  it('does nothing without enough of the supply, and says why', () => {
    const short = withSupplies(9, 9)
    expect(applyAction(short, buy('holyWater'))).toBe(short)
    expect(applyAction(short, buy('manaPotion'))).toBe(short)
    expect(whyCantBuy(short, 'holyWater')).toBe('Not enough reverence')
    expect(whyCantBuy(short, 'manaPotion')).toBe('Not enough magic crystals')
    expect(whyCantBuy(short, 'potion')).toBeNull()
    expect(whyCantBuy(gameWith(), 'holyWater')).toBe('Not enough money')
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

  it('refuses while the hero is away with a scouting party, but not once they’re back resting (n)', () => {
    const base = gameWith({ potion: 1 }, { potion: 1 })
    const scouting = withScoutingParty(base, ['a1'])
    expect(applyAction(scouting, give('potion'))).toBe(scouting)
    expect(whyCantChangeItems(scouting, firstAdventurer(scouting))).toBe('Away scouting')
    expect(whyCantChangeItems(withScoutingParty(base, ['a1'], 10_000), firstAdventurer(base))).toBeNull()
  })
})

describe('counting items', () => {
  it('counts the spare ones and the ones heroes carry', () => {
    const game = { ...gameWith({ potion: 2 }, { potion: 3 }) }
    expect(itemCounts(game, 'potion')).toEqual({ spare: 2, carried: 3 })
    expect(carryingCount(firstAdventurer(game), 'potion')).toBe(3)
  })
})
