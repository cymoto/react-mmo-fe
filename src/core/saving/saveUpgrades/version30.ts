/**
 * Save upgrade for version 30: garrison troops (see ../saveUpgrades.ts for
 * how the steps run, one version at a time).
 */
import { eachRecord, eachVillage, hasVillageList, isRecord, numberOr, type SaveData } from '../saveData'

/**
 * A garrison's price before version 30: the first cost 20,000 copper, and each
 * one after it in the same village twice the last. Written out here (not taken
 * from the config) so this upgrade never changes.
 */
const OLD_GARRISON_FIRST_COST = 20_000
const OLD_GARRISON_PRICE_GROWTH = 2

/**
 * No troops of the four kinds there were in version 30. Written out here (not taken from the
 * config's noTroops) so this upgrade never changes when a kind is added; kinds added later
 * are filled in as 0 when the save is read (see ../missingTroopKinds.ts).
 */
function noTroops(): Record<string, number> {
  return { rifleman: 0, guard: 0, mortarman: 0, priest: 0 }
}

/**
 * Version 30 added garrison troops. A village now has one garrison at most,
 * so any extra garrisons are taken down and paid back at what they cost.
 * Every garrison starts at level 1 with no troops and no escort set, convoys
 * on the road carry no troops, and there are no fights, fight result or upkeep owed yet.
 */
export function upgradeToVersion30(data: SaveData): SaveData {
  const refund = refundForExtraGarrisons(data.map)
  const map = eachVillage(data.map, (village) => withTroopFields(village, garrisonsIn(village)))
  return {
    ...data,
    version: 30,
    copper: typeof data.copper === 'number' ? data.copper + refund : data.copper,
    map: withConvoysCarryingNoTroops(map),
    fights: [],
    nextFightNumber: 1,
    fightResult: null,
    upkeepOwed: 0,
  }
}

/** What all the garrisons past the first in every village cost, added up (0 for a map with no list of villages). */
function refundForExtraGarrisons(map: unknown): number {
  if (!hasVillageList(map)) return 0
  const villages = map.villages.filter(isRecord)
  return villages.reduce((total, village) => total + extraGarrisonsRefund(garrisonsIn(village)), 0)
}

/** The world map with every convoy on the road given no troops (a map that isn't a plain object passes through). */
function withConvoysCarryingNoTroops(map: unknown): unknown {
  return isRecord(map) ? { ...map, convoys: eachRecord(map.convoys, withNoEscort) } : map
}

/** How many garrisons a saved village has (0 if its buildings can't be read). */
function garrisonsIn(village: SaveData): number {
  return isRecord(village.buildings) ? Math.max(0, Math.floor(numberOr(village.buildings.garrison, 0))) : 0
}

/** What every garrison past the first in one village cost: the 2nd 40,000, the 3rd 80,000, and so on. */
function extraGarrisonsRefund(garrisons: number): number {
  let total = 0
  for (let alreadyBuilt = 1; alreadyBuilt < garrisons; alreadyBuilt++) {
    total += Math.round(OLD_GARRISON_FIRST_COST * OLD_GARRISON_PRICE_GROWTH ** alreadyBuilt)
  }
  return total
}

/** One saved village with at most one garrison (at level 1 if it has one), and no troops or escort. */
function withTroopFields(village: SaveData, garrisons: number): SaveData {
  const kept = Math.min(1, garrisons)
  const buildings = isRecord(village.buildings) ? { ...village.buildings, garrison: kept } : village.buildings
  return { ...village, buildings, garrisonLevel: kept, troops: noTroops(), escort: noTroops() }
}

/** One saved convoy with no troops riding with it, moving (not frozen) and with no road check to come. */
function withNoEscort(convoy: SaveData): SaveData {
  return { ...convoy, troops: noTroops(), roadCheckAt: null, frozenAt: null }
}
