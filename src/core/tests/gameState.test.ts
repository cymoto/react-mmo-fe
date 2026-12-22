import { describe, expect, it } from 'vitest'
import { splitIntoCoins } from '../../economy/coins'
import { createNewGame } from '../gameState'

describe('createNewGame', () => {
  it('starts with 2 silver', () => {
    expect(splitIntoCoins(createNewGame(1000).copper)).toEqual({ gold: 0, silver: 2, bronze: 0, copper: 0 })
  })
})
