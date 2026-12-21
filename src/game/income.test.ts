import { describe, expect, it } from 'vitest'
import { copperPerSecond } from './income'
import { createNewGame } from './gameState'

describe('copperPerSecond', () => {
  it('is 1 copper per second at the start', () => {
    expect(copperPerSecond(createNewGame(0))).toBe(1)
  })
})
