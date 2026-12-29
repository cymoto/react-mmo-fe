/**
 * Money: the game counts all money in copper, as a BigInt.
 *
 * Why a BigInt? The money tiers (src/config/money.ts) go 100 copper = 1 bronze,
 * 100 bronze = 1 silver, and on up through gold and 15 gems to red diamond,
 * which is 100^18 = 10^36 copper. A plain JavaScript number only counts whole
 * numbers exactly up to about 9 * 10^15 (Number.MAX_SAFE_INTEGER); past that,
 * adding 1 copper of income can be lost to rounding. A BigInt is a whole number
 * of any size, always exact. It's written with an n on the end: 100n.
 *
 * - `Money` is a BigInt count of copper. The player's wallet (state.copper) is Money.
 * - `MoneyLike` is Money or a plain number of copper. Small amounts (most of
 *   today's prices, rewards, income per second) are still plain numbers, so
 *   every helper here takes either and gives back Money.
 *
 * TypeScript won't let a number and a BigInt be added or compared with + or <
 * directly, so use these helpers whenever the two meet.
 */
import { MONEY_STEP, MONEY_TIERS, MONEY_TIERS_SHOWN, type MoneyTierEntry, type MoneyTierId } from '../config/money'

/** An amount of money, counted in copper. */
export type Money = bigint

/** Money, or a plain number of copper (a part of a copper is dropped). */
export type MoneyLike = Money | number

/** One tier and how many of it an amount holds, like { id: 'silver', name: 'silver', kind: 'coin', count: 2 }. */
export type TierCount = MoneyTierEntry & { count: number }

/** MONEY_STEP as a BigInt, for BigInt sums. */
const STEP = BigInt(MONEY_STEP)

// ---------------------------------------------------------------------------
// Making money
// ---------------------------------------------------------------------------

/** Turns a number of copper into Money (dropping any part of a copper); Money stays as it is. */
export const toMoney = (amount: MoneyLike): Money => {
  if (typeof amount === 'bigint') return amount
  if (!Number.isFinite(amount)) throw new RangeError(`Not an amount of money: ${amount}`)
  return BigInt(Math.floor(amount))
}

/** How much copper one of this tier is worth: 1 for copper, 100 for bronze ... 100^18 for red diamond. */
export const tierValue = (tier: MoneyTierId): Money => {
  return STEP ** BigInt(tierIndex(tier))
}

/** A whole count of one tier as Money, like moneyOf(3, 'sapphire') for a price of 3 sapphire. */
export const moneyOf = (count: number, tier: MoneyTierId): Money => {
  if (!Number.isInteger(count)) throw new RangeError(`moneyOf takes a whole count, not ${count}`)
  return BigInt(count) * tierValue(tier)
}

/** A tier's place in the list: copper is 0, bronze 1 ... red diamond 18. */
const tierIndex = (tier: MoneyTierId): number => {
  return MONEY_TIERS.findIndex((each) => each.id === tier)
}

// ---------------------------------------------------------------------------
// Sums and comparisons
// ---------------------------------------------------------------------------

/** a + b. */
export const addMoney = (a: MoneyLike, b: MoneyLike): Money => {
  return toMoney(a) + toMoney(b)
}

/** a - b (below 0 if b is bigger). */
export const subtractMoney = (a: MoneyLike, b: MoneyLike): Money => {
  return toMoney(a) - toMoney(b)
}

/** -1 if a is less than b, 0 if they're the same, 1 if a is more (handy for sorting). */
export const compareMoney = (a: MoneyLike, b: MoneyLike): -1 | 0 | 1 => {
  const difference = subtractMoney(a, b)
  return difference < 0n ? -1 : difference > 0n ? 1 : 0
}

/** True when `amount` is the same as or more than `other` (like having enough to pay a price). */
export const isAtLeast = (amount: MoneyLike, other: MoneyLike): boolean => {
  return compareMoney(amount, other) >= 0
}

/**
 * Money as a plain number, for small everyday uses like a slider's top end.
 * Huge amounts stop at the biggest exact number (about 9 * 10^15 copper, 90 citrine).
 */
export const moneyToNumber = (amount: MoneyLike): number => {
  const money = toMoney(amount)
  const biggest = BigInt(Number.MAX_SAFE_INTEGER)
  return Number(money > biggest ? biggest : money < -biggest ? -biggest : money)
}

// ---------------------------------------------------------------------------
// Splitting into tiers, for showing on screen
// ---------------------------------------------------------------------------

/**
 * Splits an amount into tiers, biggest first, from the biggest tier it has
 * down to copper (tiers in between that are 0 are kept, so places line up).
 * 21,540 copper is 2 silver, 15 bronze, 40 copper. The top tier, red diamond,
 * can count past 100, since there's no tier above it to carry into.
 */
export const splitIntoTiers = (amount: MoneyLike): TierCount[] => {
  let left = toMoney(amount)
  const tiers: TierCount[] = []
  // Work upward from copper: what doesn't make a whole next tier stays here, the rest carries up.
  for (let index = 0; index < MONEY_TIERS.length; index++) {
    const isTop = index === MONEY_TIERS.length - 1
    const count = isTop ? left : left % STEP
    tiers.push({ ...MONEY_TIERS[index], count: Number(count) })
    left = isTop ? 0n : left / STEP
  }
  return dropEmptyTop(tiers.reverse())
}

/** The tiers with the zeros above the biggest tier the amount has taken off (copper always stays). */
const dropEmptyTop = (biggestFirst: TierCount[]): TierCount[] => {
  const firstWithSome = biggestFirst.findIndex((tier) => tier.count > 0)
  return firstWithSome === -1 ? biggestFirst.slice(-1) : biggestFirst.slice(firstWithSome)
}

/**
 * The MONEY_TIERS_SHOWN (4) tiers an amount shows on screen, biggest first, zeros
 * included: gold, silver, bronze and copper for anything under 1 onyx, otherwise
 * the biggest tier it has and the 3 below it (smaller tiers are too small to matter there).
 */
export const shownTiers = (amount: MoneyLike, howMany: number = MONEY_TIERS_SHOWN): TierCount[] => {
  const all = splitIntoTiers(amount)
  const padding = Math.max(0, howMany - all.length)
  // Under `howMany` tiers (a small amount): fill in the empty ones above, like "0 gold 0 silver".
  const padded = [...MONEY_TIERS.slice(all.length, all.length + padding).map((tier) => ({ ...tier, count: 0 })).reverse(), ...all]
  return padded.slice(0, howMany)
}

/** The shown tiers (see shownTiers) that aren't 0, biggest first: what a line of text names. Empty for no money at all. */
export const nonZeroShownTiers = (amount: MoneyLike): TierCount[] => {
  return shownTiers(amount).filter((tier) => tier.count > 0)
}

/** Writes an amount as text, like "2 silver 15 bronze 40 copper" or "3 sapphire". Zero tiers are left out. */
export const formatMoney = (amount: MoneyLike): string => {
  const parts = nonZeroShownTiers(amount).map((tier) => `${tier.count} ${tier.name}`)
  return parts.length > 0 ? parts.join(' ') : '0 copper'
}
