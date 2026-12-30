/** What the Barracks items picker offers for each item (items/itemPicker.ts). */
import { describe, expect, it } from 'vitest'
import type { GameState } from '../../core/gameState'
import { firstAdventurer, gameWithAdventurer } from '../../heroes/tests/testGame'
import { itemPrice } from '../items'
import { itemOffer } from '../itemPicker'

describe('itemOffer', () => {
  it('gives a spare one when the stash has some, and lets one be taken back when they carry some', () => {
    const game = gameWithAdventurer({ items: { potion: 2 } }, { itemStash: { potion: 1 } })
    expect(itemOffer(game, firstAdventurer(game), 'potion')).toEqual({
      item: 'potion',
      carrying: 2,
      spare: 1,
      give: 'give',
      price: itemPrice('potion'),
      giveReason: null,
      takeReason: null,
    })
  })

  it('offers Buy and give with none spare (greyed out without the money), and no taking back with none carried', () => {
    const poor = gameWithAdventurer({}, { copper: 0n })
    expect(itemOffer(poor, firstAdventurer(poor), 'potion')).toMatchObject({ give: 'buyAndGive', giveReason: 'Not enough money', takeReason: 'Carries none' })
    const rich = gameWithAdventurer({}, { copper: itemPrice('potion') })
    expect(itemOffer(rich, firstAdventurer(rich), 'potion')).toMatchObject({ give: 'buyAndGive', giveReason: null })
  })

  it('greys out Buy and give without the supply an item also costs', () => {
    const rich = gameWithAdventurer({}, { copper: itemPrice('holyWater') })
    expect(itemOffer(rich, firstAdventurer(rich), 'holyWater')).toMatchObject({ give: 'buyAndGive', giveReason: 'Not enough reverence' })
  })

  it('greys both out while the hero is away', () => {
    const base = gameWithAdventurer({ items: { potion: 1 } }, { itemStash: { potion: 1 } })
    const away = { ...base, activeQuest: { party: ['a1'] } } as unknown as GameState
    expect(itemOffer(away, firstAdventurer(away), 'potion')).toMatchObject({ giveReason: 'Away on a quest', takeReason: 'Away on a quest' })
  })
})
