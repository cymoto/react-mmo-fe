/** The item list and the bag helpers (items/items.ts): counting, adding and taking out items. */
import { describe, expect, it } from 'vitest'
import { moneyOf } from '../../economy/money'
import { bagLines, countOf, describeBag, isItemId, ITEM_IDS, itemPrice, itemRangeColour, itemTag, itemTagLabel, withMore, withOneLess } from '../items'

describe('the item list', () => {
  it('has the potion, costing 1 gold (n)', () => {
    expect(ITEM_IDS).toEqual(['potion'])
    expect(itemPrice('potion')).toBe(moneyOf(1, 'gold'))
  })

  it('knows a real item id from a made-up one (actions come in as plain data)', () => {
    expect(isItemId('potion')).toBe(true)
    expect(isItemId('elixir')).toBe(false)
    expect(isItemId('toString')).toBe(false)
    expect(isItemId(3)).toBe(false)
  })
})

describe('item tags', () => {
  it('tags the potion as defensive (n)', () => {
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
