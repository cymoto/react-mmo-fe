import { describe, expect, it } from 'vitest'
import { moneyOf } from '../../economy/money'
import { createNewGame } from '../gameState'

describe('createNewGame', () => {
  it('starts with 10 silver (n asked, once prices went up 5x)', () => {
    expect(createNewGame(1000).copper).toBe(moneyOf(10, 'silver'))
  })
})
