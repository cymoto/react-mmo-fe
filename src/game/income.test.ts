import { describe, expect, it } from 'vitest'
import { copperPerSecond } from './income'
import { createNewGame } from './gameState'

describe('copperPerSecond', () => {
  it('is 1 copper per second at the start', () => {
    expect(copperPerSecond(createNewGame(0))).toBe(1)
  })

  it('adds 1 copper per second for each Mine', () => {
    const game = { ...createNewGame(0), buildings: { mine: 4 } }
    expect(copperPerSecond(game)).toBe(5)
  })
})
