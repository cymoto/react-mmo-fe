/** Heroes' bags kept in step with their battle units (items/afterBattle.ts). */
import { describe, expect, it } from 'vitest'
import { makeTestUnit } from '../../battle/tests/testUnit'
import { firstAdventurer, gameWithAdventurer } from '../../heroes/tests/testGame'
import { withItemsFromUnits } from '../afterBattle'

describe('withItemsFromUnits', () => {
  const game = gameWithAdventurer({ items: { potion: 3 } })

  it('gives each hero the items their battle unit has left', () => {
    const after = withItemsFromUnits(game, [makeTestUnit({ id: 'a1', items: { potion: 1 } })])
    expect(firstAdventurer(after).items).toEqual({ potion: 1 })
    const emptied = withItemsFromUnits(game, [makeTestUnit({ id: 'a1', items: {} })])
    expect(firstAdventurer(emptied).items).toEqual({})
  })

  it('leaves heroes alone whose unit carries no bag at all, and ignores enemies and units that are no hero', () => {
    expect(withItemsFromUnits(game, [makeTestUnit({ id: 'a1' })])).toBe(game)
    expect(withItemsFromUnits(game, [makeTestUnit({ id: 'a1', side: 'enemy', items: {} })])).toBe(game)
    expect(withItemsFromUnits(game, [makeTestUnit({ id: 'troop-rifleman-1', items: {} })])).toBe(game)
  })

  it('changes nothing when the bag is the same', () => {
    expect(withItemsFromUnits(game, [makeTestUnit({ id: 'a1', items: { potion: 3 } })])).toBe(game)
  })
})
