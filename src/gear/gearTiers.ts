/**
 * Gear tiers: every weapon and armor comes in the 19 money tiers, Copper up to
 * Red diamond, each tier better than the one below by the same step (the
 * numbers are in src/config/gearTiers.ts).
 *
 * How a tiered item is written down: its plain id, an @, and the tier, like
 * "plate-armor@sapphire". A Copper item keeps its plain id ("plate-armor"), so
 * every item in a save from before tiers existed is simply Copper and keeps
 * working, with no save upgrade needed. The stash and the gear slots hold
 * these ids just as they held the plain ones.
 *
 * This file works on plain text and GearInfo only (it never looks up the
 * catalog), so the catalog (gearCatalog.ts) can use it without a loop.
 */
import { MONEY_TIERS, type MoneyTierId } from '../config/money'
import { COPPER_ONLY_WORD, GEAR_TIER_BONUS_STEP, GEAR_TIER_COLORS, GEAR_TIER_NEEDS_STEP } from '../config/gearTiers'
import { tierValue, toMoney } from '../economy/money'
import type { StatNeeds } from '../heroes/stats'
import type { BonusKind, GearInfo } from './gear'

/** A gear tier: one of the money tiers, like 'copper', 'gold' or 'sapphire'. */
export type GearTierId = MoneyTierId

/** Every tier above Copper: the ones written after an @ in an item's id. */
export type UpperGearTierId = Exclude<GearTierId, 'copper'>

/** Every tier, worst (Copper) first, in the order of MONEY_TIERS. */
export const GEAR_TIER_IDS: readonly GearTierId[] = MONEY_TIERS.map((tier) => tier.id)

/** What goes between an item's id and its tier, like the @ in "plate-armor@sapphire". */
const TIER_MARK = '@'

// ---------------------------------------------------------------------------
// The tiers themselves
// ---------------------------------------------------------------------------

/** How many tiers above Copper this is: Copper 0, Bronze 1 ... Red diamond 18. */
export const tierRank = (tier: GearTierId): number => {
  return GEAR_TIER_IDS.indexOf(tier)
}

/** The tier's name as it starts a line, like "Sapphire" or "Red diamond". */
export const tierLabel = (tier: GearTierId): string => {
  const name = MONEY_TIERS[tierRank(tier)].name
  return name.charAt(0).toUpperCase() + name.slice(1)
}

/** The tier's color (see GEAR_TIER_COLORS). */
export const tierColorOf = (tier: GearTierId): string => {
  return GEAR_TIER_COLORS[tier]
}

/** True if the text is the id of a tier. Ids come in as plain text, so the rules check. */
const isTierId = (text: string): text is GearTierId => {
  return (GEAR_TIER_IDS as readonly string[]).includes(text)
}

// ---------------------------------------------------------------------------
// Item ids with a tier
// ---------------------------------------------------------------------------

/** The id of an item in a tier: the plain id for Copper, else "id@tier". */
export const tieredGearId = (base: string, tier: GearTierId): string => {
  return tier === 'copper' ? base : `${base}${TIER_MARK}${tier}`
}

/**
 * Splits an id into the plain item id and its tier: "plate-armor@sapphire" is
 * plate armor in Sapphire, "plate-armor" is plate armor in Copper.
 * Null when the part after the @ isn't a tier.
 */
export const splitTier = (id: string): { base: string; tier: GearTierId } | null => {
  const mark = id.indexOf(TIER_MARK)
  if (mark === -1) return { base: id, tier: 'copper' }
  const tier = id.slice(mark + 1)
  return isTierId(tier) ? { base: id.slice(0, mark), tier } : null
}

/**
 * The plain item id, without its tier: what pictures and sprite sheets are named
 * by ("plate-armor@sapphire" is drawn with plate-armor's sheet). Text that isn't
 * a tiered id (a bandit's armor, a troop's outfit) comes back as it is.
 */
export const baseIdOf = (id: string): string => {
  return splitTier(id)?.base ?? id
}

/** The tiers an item comes in: all 19, except clubs, which only come in Copper. */
export const tiersOf = (base: string): readonly GearTierId[] => {
  return base.includes(COPPER_ONLY_WORD) ? ['copper'] : GEAR_TIER_IDS
}

// ---------------------------------------------------------------------------
// What a tier does to an item
// ---------------------------------------------------------------------------

/**
 * The item's details in a tier: its name says the tier, every bonus and every
 * needed stat go up by their step per tier above Copper, and its price is the
 * Copper price counted in the tier's own money. Copper gives back the very same
 * details, so Copper gear is exactly what it always was.
 */
export const withTier = (info: GearInfo, tier: GearTierId): GearInfo => {
  const steps = tierRank(tier)
  if (steps === 0) return info
  return {
    ...info,
    name: `${tierLabel(tier)} ${lowerFirst(info.name)}`,
    bonus: raisedBonus(info.bonus, steps * GEAR_TIER_BONUS_STEP),
    needs: raisedNeeds(info.needs, steps * GEAR_TIER_NEEDS_STEP),
    price: toMoney(info.price) * tierValue(tier),
  }
}

/** Every bonus the item gives, each raised by `amount`. Kinds it doesn't give stay off. */
const raisedBonus = (bonus: GearInfo['bonus'], amount: number): GearInfo['bonus'] => {
  const raised: GearInfo['bonus'] = {}
  for (const [kind, value] of Object.entries(bonus) as [BonusKind, number][]) raised[kind] = value + amount
  return raised
}

/** Every stat the item needs, each raised by `amount`. Stats it doesn't need stay unneeded. */
const raisedNeeds = (needs: StatNeeds, amount: number): StatNeeds => {
  const raised: StatNeeds = {}
  for (const [stat, value] of Object.entries(needs) as [keyof StatNeeds, number][]) raised[stat] = value + amount
  return raised
}

/** "Short sword" becomes "short sword", so it reads well after the tier's name. */
const lowerFirst = (text: string): string => {
  return text.charAt(0).toLowerCase() + text.slice(1)
}
