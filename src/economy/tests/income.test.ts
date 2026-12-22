import { describe, expect, it } from 'vitest'
import { copperPerSecond, villagesPerSecond } from '../income'
import { createNewGame } from '../../core/gameState'

describe('copperPerSecond', () => {
  it('is 1 copper per second for the kingdom itself', () => {
    expect(copperPerSecond(createNewGame(0))).toBe(1)
  })
})

describe('villagesPerSecond', () => {
  it('adds up what every village makes', () => {
    const game = createNewGame(0)
    const villages = game.map.villages.map((village, index) => ({ ...village, buildings: { ...village.buildings, copperMine: index } }))
    expect(villagesPerSecond({ ...game, map: { ...game.map, villages } }).copper).toBe(0 + 1 + 2 + 3 + 4)
  })
})
