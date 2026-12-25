import { describe, expect, it } from 'vitest'
import { splitIntoCoins } from '../../economy/coins'
import { createNewGame } from '../gameState'

describe('createNewGame', () => {
  it('starts with 10 silver (n asked, once prices went up 5x)', () => {
    expect(splitIntoCoins(createNewGame(1000).copper)).toEqual({ gold: 0, silver: 10, bronze: 0, copper: 0 })
  })
})
