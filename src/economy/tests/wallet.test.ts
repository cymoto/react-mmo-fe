import { describe, expect, it } from 'vitest'
import { createNewGame, type GameState } from '../../core/gameState'
import { moneyOf } from '../money'
import { canAfford, earn, pay } from '../wallet'

/** A new game holding this much money. */
const gameWith = (copper: bigint): GameState => {
  return { ...createNewGame(0), copper }
}

describe('the wallet', () => {
  it('can afford a price it has at least that much for', () => {
    expect(canAfford(gameWith(500n), 500)).toBe(true)
    expect(canAfford(gameWith(499n), 500)).toBe(false)
    expect(canAfford(gameWith(moneyOf(3, 'sapphire')), moneyOf(3, 'sapphire'))).toBe(true)
  })

  it('pays a price out of the wallet', () => {
    expect(pay(gameWith(500n), 120).copper).toBe(380n)
  })

  it('earns money into the wallet, exactly even when it holds gems', () => {
    expect(earn(gameWith(moneyOf(1, 'redDiamond')), 1).copper).toBe(10n ** 36n + 1n)
  })
})
