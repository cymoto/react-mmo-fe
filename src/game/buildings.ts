/**
 * Buildings: things you buy in the shop that raise your income.
 * The Mine is the only one for now. More can be added to BUILDINGS later,
 * and the shop, income and prices pick them up without other changes.
 */
import { priceAfterCharisma } from './charisma'
import type { GameState } from './gameState'

/** The names of every building, used as keys in the game state. */
export type BuildingKind = 'mine'

/** Everything the game needs to know about one kind of building. */
export interface BuildingInfo {
  /** The name shown on screen. */
  name: string
  /** What the first one costs, in copper. */
  firstCost: number
  /** How much each one earns, in copper per second. */
  copperPerSecond: number
  /** Each new one costs this many times the last one (1.15 = 15% more). */
  priceGrowth: number
}

export const BUILDINGS: Record<BuildingKind, BuildingInfo> = {
  mine: { name: 'Mine', firstCost: 10_000, copperPerSecond: 1, priceGrowth: 1.15 },
}

/** Every building kind, in the order the shop lists them. */
export const BUILDING_KINDS = Object.keys(BUILDINGS) as BuildingKind[]

/** How many of each building the player owns, like { mine: 3 }. */
export type OwnedBuildings = Record<BuildingKind, number>

/** Owning no buildings at all, for a new game. */
export function noBuildings(): OwnedBuildings {
  return { mine: 0 }
}

/**
 * The price of the next building when you already own `owned` of them.
 * The price grows by priceGrowth each time: 10,000, then 11,500, then 13,225...
 * It's rounded to whole copper because the game only counts whole coins.
 */
export function buildingCost(kind: BuildingKind, owned: number): number {
  const info = BUILDINGS[kind]
  return Math.round(info.firstCost * info.priceGrowth ** owned)
}

/** The price of the next one of this building for this player, after their Charisma discount. */
export function nextBuildingCost(state: GameState, kind: BuildingKind): number {
  return priceAfterCharisma(state, buildingCost(kind, state.buildings[kind]))
}

/** How much copper per second all of the player's buildings of this kind earn together. */
export function buildingIncome(state: GameState, kind: BuildingKind): number {
  return state.buildings[kind] * BUILDINGS[kind].copperPerSecond
}
