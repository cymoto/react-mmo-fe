/**
 * Villages: the five places around the kingdom that make resources.
 *
 * Each village has buildings (any number of each), what it has made and
 * not yet sent (stored), and how much of each resource the player wants it
 * to keep (its stockpile). Once an hour it sends everything above the
 * stockpile to the kingdom in a convoy (see convoys.ts).
 */
import { BUILDINGS } from '../config/buildings'
import { BUILDING_KINDS, emptyResources, type BuildingKind, type Resources } from './resources'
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
  /** True while bandits camp on this village's road (see banditCamps.ts). A quest from the board clears it. */
  banditCamp: boolean
}

export function newVillage(id: string, name: string): Village {
  return { id, name, buildings: noBuildings(), stored: emptyResources(), stockpile: emptyResources(), mood: null, banditCamp: false }
}

function noBuildings(): Record<BuildingKind, number> {
  const buildings = {} as Record<BuildingKind, number>
  for (const kind of BUILDING_KINDS) buildings[kind] = 0
  return buildings
}

/** How much of each resource the village makes each second (more during a festival, less in a sickness). */
export function villageRates(village: Village): Resources {
  const rates = emptyResources()
  const mood = moodOutput(village)
  for (const kind of BUILDING_KINDS) {
    const info = BUILDINGS[kind]
    if (info.makes) rates[info.makes] += village.buildings[kind] * info.perSecond * mood
  }
  return rates
}

/** What the next building of this kind costs in this village, in copper (15% more for each one already there). */
export function buildingCost(village: Village, kind: BuildingKind): number {
  const info = BUILDINGS[kind]
  return Math.round(info.firstCost * info.priceGrowth ** village.buildings[kind])
}

/** The village after `seconds` of making things. */
export function produce(village: Village, seconds: number): Village {
  if (seconds <= 0) return village
  const rates = villageRates(village)
  const stored = { ...village.stored }
  for (const kind of Object.keys(rates) as (keyof Resources)[]) stored[kind] += rates[kind] * seconds
  return { ...village, stored }
}
