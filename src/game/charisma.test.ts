import { describe, expect, it } from 'vitest'
import { charismaDiscount, priceAfterCharisma } from './charisma'
import { createNewGame } from './gameState'
import { makeTestAdventurer } from './testAdventurer'

/** A game whose roster has adventurers with these Charisma values. */
function gameWithCharisma(...charismaValues: number[]) {
  const adventurers = charismaValues.map((charisma, index) =>
    makeTestAdventurer({ id: `a${index}`, stats: { ...makeTestAdventurer().stats, charisma } }),
  )
  return { ...createNewGame(0), adventurers }
}

describe('charismaDiscount', () => {
  it('is nothing with no adventurers', () => {
    expect(charismaDiscount(createNewGame(0))).toBe(0)
  })

  it('is 1% per point of the best Charisma on the roster', () => {
    expect(charismaDiscount(gameWithCharisma(2, 5, 3))).toBeCloseTo(0.05)
  })

  it('never goes over 25%', () => {
    expect(charismaDiscount(gameWithCharisma(40))).toBeCloseTo(0.25)
  })
})

describe('priceAfterCharisma', () => {
  it('takes the discount off and rounds to whole copper', () => {
    expect(priceAfterCharisma(gameWithCharisma(5), 1_001)).toBe(951)
  })

  it('leaves the price alone with no adventurers', () => {
    expect(priceAfterCharisma(createNewGame(0), 1_000)).toBe(1_000)
  })
})
