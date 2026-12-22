/**
 * Resources: the five things villages make and the kingdom collects.
 *
 * - copper: money. In the kingdom it's simply the player's copper (state.copper).
 * - gunpowder: used by muskets and mortars on quests.
 * - arrows: used by bows on quests.
 * - reverence: used by miracles on quests.
 * - crystals (magic crystals): used by spells on quests.
 *
 * Everything but copper is a "supply": a quest takes all the kingdom's
 * supplies with it and brings back what's left.
 *
 * Amounts in a village can have parts (a fletcher makes 0.1 arrows a second),
 * but only whole items travel in a convoy.
 */
import type { AmmoKind } from '../gear/gear'

export const RESOURCE_KINDS = ['copper', 'gunpowder', 'arrows', 'reverence', 'crystals'] as const
export type ResourceKind = (typeof RESOURCE_KINDS)[number]

/** An amount of each resource, like { copper: 120, arrows: 4, ... }. */
export type Resources = Record<ResourceKind, number>

/** The resources a quest can use up: everything but copper. */
export const SUPPLY_KINDS = ['gunpowder', 'arrows', 'reverence', 'crystals'] as const satisfies readonly ResourceKind[]
export type SupplyKind = (typeof SUPPLY_KINDS)[number]
export type Supplies = Record<SupplyKind, number>

/**
 * The supplies that weapons use up must be real supplies. This line makes
 * the build fail if a weapon ever names an ammo kind that isn't a supply
 * (the type becomes `never`, and `true` can't be a `never`).
 */
const AMMO_IS_A_SUPPLY: AmmoKind extends SupplyKind ? true : never = true
void AMMO_IS_A_SUPPLY

/** The names shown on screen. */
export const RESOURCE_LABELS: Record<ResourceKind, string> = {
  copper: 'Copper',
  gunpowder: 'Gunpowder',
  arrows: 'Arrows',
  reverence: 'Reverence',
  crystals: 'Magic crystals',
}

/** Every kind of village building. Their numbers are in src/config/buildings.ts. */
export const BUILDING_KINDS = ['copperMine', 'alchemist', 'fletcher', 'mageOutpost', 'temple', 'garrison', 'stable'] as const
export type BuildingKind = (typeof BUILDING_KINDS)[number]

/** What the config says about one kind of building. */
export interface BuildingInfo {
  name: string
  /** The price of the first one in a village, in copper. */
  firstCost: number
  /** Each one after that in the same village costs this many times the last. */
  priceGrowth: number
  /** What it makes, or null for a garrison or stable (they help in other ways). */
  makes: ResourceKind | null
  /** How much it makes each second. */
  perSecond: number
}

export function emptyResources(): Resources {
  return { copper: 0, gunpowder: 0, arrows: 0, reverence: 0, crystals: 0 }
}

export function emptySupplies(): Supplies {
  return { gunpowder: 0, arrows: 0, reverence: 0, crystals: 0 }
}

/** Two piles added together. */
export function addResources(a: Resources, b: Resources): Resources {
  return mapKinds((kind) => a[kind] + b[kind])
}

/** Two piles of supplies added together. */
export function addSupplies(a: Supplies, b: Supplies): Supplies {
  return mapSupplyKinds((kind) => a[kind] + b[kind])
}

/** How many more of each supply `after` has than `before` (never below 0), like the supplies that came in between two moments. */
export function suppliesGained(before: Supplies, after: Supplies): Supplies {
  return mapSupplyKinds((kind) => Math.max(0, after[kind] - before[kind]))
}

/** True when there's at least one supply in the pile. */
export function hasAnySupplies(pile: Supplies): boolean {
  return SUPPLY_KINDS.some((kind) => pile[kind] > 0)
}

/**
 * Splits a village's store into what a convoy takes (the whole items above
 * the stockpile) and what stays (the stockpile, plus any part-made item).
 */
export function excessOver(stored: Resources, stockpile: Resources): { load: Resources; left: Resources } {
  // Rounded down, because only whole items travel; never below 0 when there's less than the stockpile.
  const load = mapKinds((kind) => Math.max(0, Math.floor(stored[kind] - stockpile[kind])))
  const left = mapKinds((kind) => stored[kind] - load[kind])
  return { load, left }
}

/** How many items are in the pile, counting every `copperPerItem` copper (100 unless given) as one. Used for a village's raid defense. */
export function storedItems(pile: Resources, copperPerItem = 100): number {
  return pile.copper / copperPerItem + SUPPLY_KINDS.reduce((total, kind) => total + pile[kind], 0)
}

/** True when the pile has nothing in it. */
export function isEmpty(pile: Resources): boolean {
  return RESOURCE_KINDS.every((kind) => pile[kind] === 0)
}

/** Splits a pile into its supplies and its copper (what's `left` is the copper alone). */
export function takeSupplies(pile: Resources): { taken: Supplies; left: Resources } {
  const taken = mapSupplyKinds((kind) => pile[kind])
  return { taken, left: { ...emptyResources(), copper: pile.copper } }
}

/** A pile made by working out each kind's amount, like mapping over an array but for the five resources. */
function mapKinds(amountOf: (kind: ResourceKind) => number): Resources {
  const pile = emptyResources()
  for (const kind of RESOURCE_KINDS) pile[kind] = amountOf(kind)
  return pile
}

/** The same as mapKinds, for the four supplies only. */
function mapSupplyKinds(amountOf: (kind: SupplyKind) => number): Supplies {
  const pile = emptySupplies()
  for (const kind of SUPPLY_KINDS) pile[kind] = amountOf(kind)
  return pile
}
