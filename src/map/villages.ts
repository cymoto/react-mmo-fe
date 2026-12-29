/**
 * Villages: the five places around the kingdom that make resources.
 *
 * Each village has buildings (any number of each), what it has made and
 * not yet sent (stored), and how much of each resource the player wants it
 * to keep (its stockpile). Every 30 minutes it sends everything above the
 * stockpile to the kingdom in a convoy (see map/convoys/convoys.ts and map/worldClock/worldClock.ts).
 *
 * Like the rest of the map, a village is plain data: every function here
 * gives back a changed copy instead of changing the village it was given.
 */
import { BUILDINGS } from '../config/buildings'
import { noTroops, type TroopCounts } from '../config/troops'
import { DEFAULT_ESCORT } from '../config/garrison'
import { BUILDING_KINDS, RESOURCE_KINDS, emptyResources, type BuildingKind, type Resources } from './resources'
import { moodOutput, type VillageMood } from './villageMoods'

export interface Village {
  /** "v1" to "v5". */
  id: string
  name: string
  /** How many of each building the village has. */
  buildings: Record<BuildingKind, number>
  /** What it has made and not sent yet. Amounts can have parts. */
  stored: Resources
  /** How much of each resource it keeps when a convoy leaves. */
  stockpile: Resources
  /** A festival, a sickness or a grateful mood going on right now, or null (see villageMoods.ts). */
  mood: VillageMood | null
  /** True while bandits camp on this village's road (see map/raids/banditCamps.ts). A quest from the board clears it. */
  banditCamp: boolean
  /** The garrison's level: 1 when it's built, raised by upgrades (see map/garrison/garrison.ts). 0 with no garrison. */
  garrisonLevel: number
  /** The garrison's troops at home right now (troops out with a convoy or in a fight aren't counted here). */
  troops: TroopCounts
  /** How many of each troop go with every convoy (the escort). A convoy takes what's at home, up to this. */
  escort: TroopCounts
}

/** A brand-new village: no buildings, nothing stored, no stockpile, no mood, no bandit camp, no troops, and the default escort. */
export const newVillage = (id: string, name: string): Village => {
  return {
    id,
    name,
    buildings: noBuildings(),
    stored: emptyResources(),
    stockpile: emptyResources(),
    mood: null,
    banditCamp: false,
    garrisonLevel: 0,
    troops: noTroops(),
    // 1 of each troop rides with every convoy unless the player changes it (see DEFAULT_ESCORT).
    escort: { ...DEFAULT_ESCORT },
  }
}

/** A count of 0 for every kind of building. */
const noBuildings = (): Record<BuildingKind, number> => {
  const buildings = {} as Record<BuildingKind, number>
  for (const kind of BUILDING_KINDS) buildings[kind] = 0
  return buildings
}

/** How much of each resource the village makes each second (more during a festival, less in a sickness). */
export const villageRates = (village: Village): Resources => {
  const rates = emptyResources()
  const moodMultiplier = moodOutput(village)
  for (const kind of BUILDING_KINDS) {
    const info = BUILDINGS[kind]
    // Garrisons and stables make nothing (their `makes` is null).
    if (info.makes) rates[info.makes] += village.buildings[kind] * info.perSecond * moodMultiplier
  }
  return rates
}

/**
 * What the next building of this kind costs in this village, in copper.
 * Each one already there multiplies the price by the building's priceGrowth
 * (1.15 = 15% more each time), counted per village.
 */
export const buildingCost = (village: Village, kind: BuildingKind): number => {
  const info = BUILDINGS[kind]
  const alreadyBuilt = village.buildings[kind]
  return Math.round(info.firstCost * info.priceGrowth ** alreadyBuilt)
}

/** The same village with one more of this building: lets a screen show what building it would change, before you buy it. */
export const withOneMore = (village: Village, kind: BuildingKind): Village => {
  return { ...village, buildings: { ...village.buildings, [kind]: village.buildings[kind] + 1 } }
}

/** The village after raiders took everything it had stored. */
export const withNothingStored = (village: Village): Village => {
  return { ...village, stored: emptyResources() }
}

/** The village after `seconds` of making things (the same village if no time passed). */
export const produce = (village: Village, seconds: number): Village => {
  if (seconds <= 0) return village
  const rates = villageRates(village)
  const stored = { ...village.stored }
  for (const kind of RESOURCE_KINDS) stored[kind] += rates[kind] * seconds
  return { ...village, stored }
}
