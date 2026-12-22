import { describe, expect, it } from 'vitest'
import { formatCoins, splitIntoCoins } from '../coins'

describe('splitIntoCoins', () => {
  it('keeps small amounts as copper', () => {
    expect(splitIntoCoins(42)).toEqual({ gold: 0, silver: 0, bronze: 0, copper: 42 })
  })

  it('turns every 100 copper into 1 bronze', () => {
    expect(splitIntoCoins(250)).toEqual({ gold: 0, silver: 0, bronze: 2, copper: 50 })
  })

  it('turns every 100 bronze into 1 silver', () => {
    expect(splitIntoCoins(21_540)).toEqual({ gold: 0, silver: 2, bronze: 15, copper: 40 })
  })

  it('turns every 100 silver into 1 gold', () => {
    expect(splitIntoCoins(3_010_203)).toEqual({ gold: 3, silver: 1, bronze: 2, copper: 3 })
  })
})

describe('formatCoins', () => {
  it('shows only the coins you have, biggest first', () => {
    expect(formatCoins(21_540)).toBe('2 silver 15 bronze 40 copper')
  })

  it('skips coins that are zero', () => {
    expect(formatCoins(1_000_005)).toBe('1 gold 5 copper')
  })

  it('shows 0 copper when you have nothing', () => {
    expect(formatCoins(0)).toBe('0 copper')
  })
})
