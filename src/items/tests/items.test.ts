/** The item list and the bag helpers (items/items.ts): counting, adding and taking out items. */
import { describe, expect, it } from 'vitest'
import { moneyOf } from '../../economy/money'
import { bagLines, countOf, describeBag, isItemId, ITEM_IDS, itemPrice, itemRangeColour, itemSupplyPrice, itemSupplyText, itemTag, itemTagLabel, withMore, withOneLess } from '../items'

describe('the item list', () => {
  it('has the potion, costing 1 gold (n)', () => {
    expect(ITEM_IDS).toEqual(['potion', 'holyWater', 'manaPotion'])
    expect(itemPrice('potion')).toBe(moneyOf(1, 'gold'))
    expect(itemSupplyPrice('potion')).toBeNull()
  })

  it('has holy water, costing 1 gold and 10 reverence (n)', () => {
    expect(itemPrice('holyWater')).toBe(moneyOf(1, 'gold'))
    expect(itemSupplyPrice('holyWater')).toEqual({ count: 10, kind: 'reverence' })
  })

  it('has the mana potion, costing 1 gold and 10 magic crystals (n)', () => {
    expect(itemPrice('manaPotion')).toBe(moneyOf(1, 'gold'))
    expect(itemSupplyPrice('manaPotion')).toEqual({ count: 10, kind: 'crystals' })
  })

  it('knows a real item id from a made-up one (actions come in as plain data)', () => {
    expect(isItemId('potion')).toBe(true)
    expect(isItemId('elixir')).toBe(false)
    expect(isItemId('toString')).toBe(false)
    expect(isItemId(3)).toBe(false)
  })
})

describe('itemSupplyText', () => {
  it('says the supply an item also costs in words, or nothing when it costs only money', () => {
    expect(itemSupplyText('holyWater')).toBe('10 reverence')
    expect(itemSupplyText('manaPotion')).toBe('10 magic crystals')
    expect(itemSupplyText('potion')).toBeNull()
  })
})

describe('item tags', () => {
  it('tags the potion, holy water and the mana potion as defensive (n)', () => {
    expect(ITEM_IDS.map(itemTag)).toEqual(['defensive', 'defensive', 'defensive'])
    expect(itemTag('potion')).toBe('defensive')
    expect(itemTagLabel('potion')).toBe('Defensive')
  })

  it('shows a defensive item\'s range in green and an offensive one\'s in red (n)', () => {
    expect(itemRangeColour('defensive')).toBe('green')
    expect(itemRangeColour('offensive')).toBe('red')
  })
})

describe('a bag of items', () => {
  it('counts what is in it, and an item that isn’t there counts as 0', () => {
    expect(countOf({ potion: 3 }, 'potion')).toBe(3)
    expect(countOf({}, 'potion')).toBe(0)
    expect(countOf(undefined, 'potion')).toBe(0)
  })

  it('adds items without changing the old bag', () => {
    const bag = { potion: 1 }
    expect(withMore(bag, 'potion', 2)).toEqual({ potion: 3 })
    expect(withMore({}, 'potion')).toEqual({ potion: 1 })
    expect(bag).toEqual({ potion: 1 })
  })

  it('takes one out, leaving the item out of the bag once none are left', () => {
    expect(withOneLess({ potion: 2 }, 'potion')).toEqual({ potion: 1 })
    expect(withOneLess({ potion: 1 }, 'potion')).toEqual({})
    expect(withOneLess({}, 'potion')).toEqual({})
  })

  it('lists what it holds in the item list’s order, and says it in words', () => {
    expect(bagLines({ potion: 2 })).toEqual([{ item: 'potion', count: 2 }])
    expect(bagLines({})).toEqual([])
    expect(describeBag({ potion: 2 })).toBe('Potion ×2')
    expect(describeBag({})).toBe('none')
  })
})
