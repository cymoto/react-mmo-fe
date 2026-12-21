import { describe, expect, it } from 'vitest'
import { BUILDINGS, buildingCost, buildingIncome } from './buildings'
import { createNewGame } from './gameState'

describe('the Mine', () => {
  it('first costs 100 bronze (10,000 copper)', () => {
    expect(buildingCost('mine', 0)).toBe(10_000)
  })

  it('costs 15% more for each Mine you already own', () => {
    expect(buildingCost('mine', 1)).toBe(11_500)
    expect(buildingCost('mine', 2)).toBe(13_225)
  })

  it('adds 1 copper per second each', () => {
    expect(BUILDINGS.mine.copperPerSecond).toBe(1)
  })
})

describe('buildingIncome', () => {
  it('is 0 when you own none', () => {
    expect(buildingIncome(createNewGame(0), 'mine')).toBe(0)
  })

  it('is the income of one building times how many you own', () => {
    const game = { ...createNewGame(0), buildings: { mine: 3 } }
    expect(buildingIncome(game, 'mine')).toBe(3)
  })
})
