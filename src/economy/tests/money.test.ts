import { describe, expect, it } from 'vitest'
import {
  addMoney,
  compareMoney,
  formatMoney,
  isAtLeast,
  moneyOf,
  moneyToNumber,
  nonZeroShownTiers,
  shownTiers,
  splitIntoTiers,
  subtractMoney,
  tierValue,
  toMoney,
} from '../money'
import { MONEY_TIERS } from '../../config/money'

/** The tiers as "count id" pairs, which reads better in a test than whole tier objects. */
function counts(tiers: { id: string; count: number }[]): string[] {
  return tiers.map((tier) => `${tier.count} ${tier.id}`)
}

describe('the money tiers', () => {
  it('go copper, the coins, then the 15 gems up to red diamond', () => {
    expect(MONEY_TIERS.map((tier) => tier.id)).toEqual([
      'copper', 'bronze', 'silver', 'gold',
      'onyx', 'amethyst', 'citrine', 'garnet', 'peridot', 'topaz', 'aquamarine', 'opal',
      'tanzanite', 'sapphire', 'emerald', 'ruby', 'diamond', 'alexandrite', 'redDiamond',
    ])
  })

  it('are coins up to gold and gems above it', () => {
    expect(MONEY_TIERS.filter((tier) => tier.kind === 'coin').map((tier) => tier.id)).toEqual(['copper', 'bronze', 'silver', 'gold'])
    expect(MONEY_TIERS.filter((tier) => tier.kind === 'gem')).toHaveLength(15)
  })
})

describe('tierValue', () => {
  it('is 100 of the tier below', () => {
    expect(tierValue('copper')).toBe(1n)
    expect(tierValue('bronze')).toBe(100n)
    expect(tierValue('gold')).toBe(1_000_000n)
    expect(tierValue('onyx')).toBe(100n * tierValue('gold'))
  })

  it('stays exact all the way up to red diamond (100^18 copper)', () => {
    expect(tierValue('redDiamond')).toBe(10n ** 36n)
  })
})

describe('moneyOf', () => {
  it('turns a count of one tier into copper', () => {
    expect(moneyOf(3, 'silver')).toBe(30_000n)
    expect(moneyOf(3, 'sapphire')).toBe(3n * 100n ** 13n)
  })

  it('only takes whole counts', () => {
    expect(() => moneyOf(1.5, 'gold')).toThrow()
  })
})

describe('toMoney', () => {
  it('keeps a bigint as it is', () => {
    expect(toMoney(12n)).toBe(12n)
  })

  it('turns a number of copper into money, dropping any part of a copper', () => {
    expect(toMoney(250)).toBe(250n)
    expect(toMoney(2.9)).toBe(2n)
  })

  it('refuses a number that is not a real amount', () => {
    expect(() => toMoney(Number.NaN)).toThrow()
    expect(() => toMoney(Number.POSITIVE_INFINITY)).toThrow()
  })
})

describe('adding, subtracting and comparing', () => {
  it('adds and subtracts exactly, even far past what a plain number can hold', () => {
    const lots = moneyOf(1, 'redDiamond')
    expect(addMoney(lots, 1)).toBe(10n ** 36n + 1n)
    expect(subtractMoney(addMoney(lots, 1), lots)).toBe(1n)
  })

  it('mixes numbers and bigints', () => {
    expect(addMoney(5, 7n)).toBe(12n)
    expect(subtractMoney(5n, 7)).toBe(-2n)
  })

  it('compares two amounts', () => {
    expect(compareMoney(1, 2n)).toBe(-1)
    expect(compareMoney(2n, 2)).toBe(0)
    expect(compareMoney(moneyOf(1, 'onyx'), 5)).toBe(1)
    expect(isAtLeast(100n, 100)).toBe(true)
    expect(isAtLeast(99n, 100)).toBe(false)
  })

  it('turns money back into a plain number for small uses, never past the biggest exact number', () => {
    expect(moneyToNumber(250n)).toBe(250)
    expect(moneyToNumber(moneyOf(1, 'redDiamond'))).toBe(Number.MAX_SAFE_INTEGER)
  })
})

describe('splitIntoTiers', () => {
  it('keeps small amounts as copper', () => {
    expect(counts(splitIntoTiers(42))).toEqual(['42 copper'])
  })

  it('carries every 100 of a tier up to the next, biggest first', () => {
    expect(counts(splitIntoTiers(21_540n))).toEqual(['2 silver', '15 bronze', '40 copper'])
    expect(counts(splitIntoTiers(3_010_203n))).toEqual(['3 gold', '1 silver', '2 bronze', '3 copper'])
  })

  it('carries gold up into the gems', () => {
    expect(counts(splitIntoTiers(moneyOf(1, 'amethyst') + moneyOf(2, 'gold')))).toEqual(['1 amethyst', '0 onyx', '2 gold', '0 silver', '0 bronze', '0 copper'])
  })

  it('lets red diamonds, the top tier, pile up past 100', () => {
    expect(splitIntoTiers(moneyOf(250, 'redDiamond'))[0]).toMatchObject({ id: 'redDiamond', count: 250 })
  })

  it('shows 0 copper for nothing', () => {
    expect(counts(splitIntoTiers(0n))).toEqual(['0 copper'])
  })
})

describe('shownTiers', () => {
  it('shows gold, silver, bronze and copper for anything under 1 onyx, zeros too', () => {
    expect(counts(shownTiers(250n))).toEqual(['0 gold', '0 silver', '2 bronze', '50 copper'])
  })

  it('shows the 4 tiers from the biggest one you have downward', () => {
    expect(counts(shownTiers(moneyOf(3, 'sapphire') + moneyOf(4, 'opal') + 9n))).toEqual(['3 sapphire', '0 tanzanite', '4 opal', '0 aquamarine'])
  })
})

describe('nonZeroShownTiers', () => {
  it('keeps only the shown tiers that are not 0', () => {
    expect(counts(nonZeroShownTiers(1_000_005n))).toEqual(['1 gold', '5 copper'])
    expect(nonZeroShownTiers(0)).toEqual([])
  })
})

describe('formatMoney', () => {
  it('shows only the tiers you have, biggest first', () => {
    expect(formatMoney(21_540)).toBe('2 silver 15 bronze 40 copper')
  })

  it('skips tiers that are zero', () => {
    expect(formatMoney(1_000_005n)).toBe('1 gold 5 copper')
  })

  it('shows 0 copper when you have nothing', () => {
    expect(formatMoney(0)).toBe('0 copper')
  })

  it('names gems, up to the 4 biggest tiers', () => {
    expect(formatMoney(moneyOf(3, 'sapphire'))).toBe('3 sapphire')
    expect(formatMoney(moneyOf(2, 'redDiamond') + moneyOf(5, 'alexandrite') + 1n)).toBe('2 red diamond 5 alexandrite')
  })
})
