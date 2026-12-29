import { describe, expect, it } from 'vitest'
import { moneyOf } from '../../economy/money'
import { createNewGame } from '../gameState'

describe('createNewGame', () => {
  it('starts with 10 silver (n asked, once prices went up 5x) and the clock at the start time', () => {
    const game = createNewGame(1000)
    expect(game.copper).toBe(moneyOf(10, 'silver'))
    expect(game.lastTickAt).toBe(1000)
  })
})
