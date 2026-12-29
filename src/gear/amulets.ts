/**
 * Amulets: the third gear slot. Every hero can wear one amulet.
 *
 * An amulet comes in one of the 19 money tiers (copper, bronze, silver, gold, then the
 * 15 gems up to red diamond; see src/config/money.ts). It gives stat points: 1 for a
 * copper amulet and 1 more for each tier up, so a red diamond amulet gives 19. The
 * player picks which stats the points go into when they put the amulet on, and can
 * pick again later for free.
 *
 * Unlike weapons and armor, amulets aren't in the armory's item list (GEAR): one
 * amulet is just its tier. Spare amulets sit in their own bag, state.amuletStash.
 * The rules for buying, equipping and re-picking are in amuletShop.ts.
 *
 * The points add to the hero's own stats everywhere stats count: what other gear
 * needs, battle stats, HP, MP and Divinity. (Learning spells still goes by the hero's
 * own stats, since a spell once learned is never forgotten.)
 *
 * The numbers live in src/config/amulets.ts.
 */
import { AMULET_COPPER_PRICE, AMULET_FIRST_TIER_POINTS, AMULET_POINTS_PER_TIER } from '../config/amulets'
import { MONEY_TIERS, type MoneyTierId } from '../config/money'
import { moneyOf, type Money } from '../economy/money'
import type { Adventurer } from '../heroes/adventurers'
import { isStatName, STAT_INFO, STAT_NAMES, type Stats } from '../heroes/stats'

/** An amulet's tier: one of the money tiers, like 'gold' or 'sapphire'. */
export type AmuletTier = MoneyTierId

/** Where an amulet's points go, like { strength: 2, faith: 1 }. A stat left out gets none. */
export type AmuletPoints = Partial<Stats>

/** The amulet a hero wears: its tier and where its points went. */
export interface WornAmulet {
  tier: AmuletTier
  points: AmuletPoints
}

/** Every amulet tier, copper first, red diamond last (the money tiers' order). */
export const AMULET_TIERS: readonly AmuletTier[] = MONEY_TIERS.map((tier) => tier.id)

// ---------------------------------------------------------------------------
// One tier: its points, price and name
// ---------------------------------------------------------------------------

/** True if the text is a real tier. Actions come in as plain data, so the rules check. */
export const isAmuletTier = (text: unknown): text is AmuletTier => {
  return typeof text === 'string' && (AMULET_TIERS as readonly string[]).includes(text)
}

/** How many stat points an amulet of this tier gives: 1 for copper, up to 19 for red diamond. */
export const amuletPoints = (tier: AmuletTier): number => {
  return AMULET_FIRST_TIER_POINTS + AMULET_POINTS_PER_TIER * AMULET_TIERS.indexOf(tier)
}

/** What an amulet costs: the same count of its own tier's unit for every tier (a gold amulet costs gold). */
export const amuletPrice = (tier: AmuletTier): Money => {
  return moneyOf(AMULET_COPPER_PRICE, tier)
}

/** The name players read, like "Gold amulet" or "Red diamond amulet". */
export const amuletName = (tier: AmuletTier): string => {
  const tierName = MONEY_TIERS[AMULET_TIERS.indexOf(tier)].name
  return `${tierName[0].toUpperCase()}${tierName.slice(1)} amulet`
}

// ---------------------------------------------------------------------------
// Spreading the points
// ---------------------------------------------------------------------------

/**
 * True when `points` is a fair spread for this tier: only real stats, whole numbers
 * of 0 or more, adding up to exactly the tier's points. Any split is fine.
 */
export const isValidSpread = (tier: AmuletTier, points: unknown): points is AmuletPoints => {
  if (!isPlainObject(points)) return false
  const entries = Object.entries(points)
  const allFair = entries.every(([stat, count]) => isStatName(stat) && isWholeAndNotNegative(count))
  return allFair && sumOf(entries.map(([, count]) => count as number)) === amuletPoints(tier)
}

/** The spread with stats that got 0 points left out, so saves stay small and tidy. */
export const withoutEmptyStats = (points: AmuletPoints): AmuletPoints => {
  return Object.fromEntries(Object.entries(points).filter(([, count]) => (count ?? 0) > 0))
}

/** A spread's points added up. */
export const pointsSpent = (points: AmuletPoints): number => {
  return sumOf(STAT_NAMES.map((stat) => points[stat] ?? 0))
}

/** Where the points went, in words, like "+2 STR, +1 FAI" (in the stats' usual order). */
export const describeAmuletPoints = (points: AmuletPoints): string => {
  const parts = STAT_NAMES.filter((stat) => (points[stat] ?? 0) > 0).map((stat) => `+${points[stat]} ${STAT_INFO[stat].short}`)
  return parts.length > 0 ? parts.join(', ') : 'no points yet'
}

/** True for a plain object like { strength: 1 } (not null, not a list, not a number). */
const isPlainObject = (value: unknown): value is Record<string, unknown> => {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** True for 0, 1, 2... (not 1.5, not -1, not text). */
const isWholeAndNotNegative = (value: unknown): boolean => {
  return Number.isInteger(value) && (value as number) >= 0
}

const sumOf = (numbers: number[]): number => {
  return numbers.reduce((total, each) => total + each, 0)
}

// ---------------------------------------------------------------------------
// What a worn amulet does for a hero
// ---------------------------------------------------------------------------

/** The amulet the hero wears, or null. (Troops and old data may have no amulet slot at all.) */
export const wornAmulet = (adventurer: Adventurer): WornAmulet | null => {
  return adventurer.gear.amulet ?? null
}

/** The points the hero's amulet adds, like { strength: 2 }, or {} with no amulet. */
export const amuletStatBonus = (adventurer: Adventurer): AmuletPoints => {
  return wornAmulet(adventurer)?.points ?? {}
}

/**
 * The hero's own stats plus their amulet's points (before weapons and armor).
 * This is what gear needs are checked against and what HP comes from.
 */
export const statsWithAmulet = (adventurer: Adventurer): Stats => {
  const bonus = amuletStatBonus(adventurer)
  const stats = { ...adventurer.stats }
  for (const stat of STAT_NAMES) stats[stat] += bonus[stat] ?? 0
  return stats
}
