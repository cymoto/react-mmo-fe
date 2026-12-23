/**
 * The garrison: a village can build one, then hire troops in it and upgrade it.
 *
 * - A garrison starts at level 1. Each level costs more copper, gives room
 *   for more troops, makes raids on the village and its road less likely
 *   (see raids.ts), and makes the village's troops tougher in battle.
 * - Troops cost copper to hire (once), and a little copper each day to keep
 *   (see economy/upkeep.ts).
 * - Troops guard the village (see raids.ts) and ride with its convoys as
 *   escorts (see Village.escort and the world clock).
 *
 * These are the small questions a screen asks ("how much is the next
 * level?", "can I hire a guard here?"). The actions that change things are
 * in garrisonActions.ts. The numbers are in src/config/garrison.ts.
 */
import {
  GARRISON_LEVEL_FIRST_PRICE,
  GARRISON_LEVEL_PRICE_GROWTH,
  GARRISON_MAX_LEVEL,
  GARRISON_START_LEVEL,
  TROOP_CAP_BASE,
  TROOP_CAP_PER_LEVEL,
  TROOP_PRICES,
} from '../config/garrison'
import { noTroops, type TroopCounts, type TroopKind } from '../config/troops'
import type { GameState } from '../core/gameState'
import { addTroops, totalTroops } from './troopCounts'
import type { Village } from './villages'
import { findVillage } from './worldMap'

// --- One village's garrison ---

/** True when the village has built its garrison. */
export function hasGarrison(village: Village): boolean {
  return village.buildings.garrison > 0
}

/** The garrison's level: 0 with no garrison, and never below GARRISON_START_LEVEL once it's built. */
export function garrisonLevel(village: Village): number {
  if (!hasGarrison(village)) return 0
  return Math.max(GARRISON_START_LEVEL, village.garrisonLevel)
}

/** How many troops the garrison has room for (home, out with convoys and in fights all count): 0 with no garrison. */
export function troopCap(village: Village): number {
  if (!hasGarrison(village)) return 0
  return TROOP_CAP_BASE + TROOP_CAP_PER_LEVEL * (garrisonLevel(village) - GARRISON_START_LEVEL)
}

/** What hiring one troop of this kind costs, in copper. */
export function troopPrice(kind: TroopKind): number {
  return TROOP_PRICES[kind]
}

/** What the garrison's next level costs, in copper, or null with no garrison or at the top level. */
export function levelPrice(village: Village): number | null {
  const level = garrisonLevel(village)
  if (level === 0 || level >= GARRISON_MAX_LEVEL) return null
  return Math.round(GARRISON_LEVEL_FIRST_PRICE * GARRISON_LEVEL_PRICE_GROWTH ** (level - GARRISON_START_LEVEL))
}

// --- Counting a village's troops ---

/** The village's troops at home right now (not out with a convoy or in a fight). */
export function troopsAt(village: Village): TroopCounts {
  return village.troops
}

/**
 * Every troop the village has: at home, riding with its convoys, and
 * holding the walls in a defense fight. This is what the cap and the upkeep count.
 * (An ambush fight's troops are its convoy's escort, so they're counted once, on the convoy.)
 */
export function troopsOwned(state: GameState, villageId: string): TroopCounts {
  const village = findVillage(state.map, villageId)
  if (!village) return noTroops()
  return [...troopsOnConvoys(state, villageId), ...troopsOnTheWalls(state, villageId)].reduce(addTroops, village.troops)
}

/** The escort of each of the village's convoys on the road (frozen ones too). */
function troopsOnConvoys(state: GameState, villageId: string): TroopCounts[] {
  return state.map.convoys.filter((convoy) => convoy.village === villageId).map((convoy) => convoy.troops)
}

/** The troops holding the village's walls in a defense fight (none, or one count). */
function troopsOnTheWalls(state: GameState, villageId: string): TroopCounts[] {
  return state.fights.filter((fight) => fight.kind === 'defense' && fight.village === villageId).map((fight) => fight.troops)
}

/** Every troop in the whole kingdom, in every village. Upkeep is charged on this. */
export function allTroops(state: GameState): number {
  return state.map.villages.reduce((total, village) => total + totalTroops(troopsOwned(state, village.id)), 0)
}

// --- What the player may do (null means yes; otherwise the reason why not, for a screen to show) ---

/** Why the player can't hire one troop of this kind in this village right now, or null if they can. */
export function canBuyTroop(state: GameState, villageId: string, kind: TroopKind): string | null {
  const village = findVillage(state.map, villageId)
  if (!village) return 'No such village'
  if (!hasGarrison(village)) return 'Build a garrison first'
  if (totalTroops(troopsOwned(state, villageId)) >= troopCap(village)) return 'The garrison is full'
  if (state.copper < troopPrice(kind)) return 'Not enough copper'
  return null
}

/** Why the player can't upgrade this village's garrison right now, or null if they can. */
export function canUpgradeGarrison(state: GameState, villageId: string): string | null {
  const village = findVillage(state.map, villageId)
  if (!village) return 'No such village'
  if (!hasGarrison(village)) return 'Build a garrison first'
  const price = levelPrice(village)
  if (price === null) return 'The garrison is at its top level'
  if (state.copper < price) return 'Not enough copper'
  return null
}
