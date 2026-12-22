/**
 * Raids: raiders can hit a village (each time its convoy is due to leave, every 30 minutes) or a convoy on its road.
 *
 * - Garrisons make both less likely: each one keeps only 80% of the chance.
 *   A grateful village is raided less too (see villageMoods.ts), and a
 *   bandit camp on a road makes its convoys much likelier to be robbed (see banditCamps.ts).
 * - When a village is raided, it may beat the raiders off. The more it has
 *   stored, the better its chance (its people have more to fight for).
 * - A village that loses a raid loses everything it had stored.
 *   A convoy that's robbed loses its whole load.
 *
 * The numbers are in src/config/map.ts.
 */
import {
  COPPER_PER_STORED_ITEM,
  DEFENSE_BASE,
  DEFENSE_MAX,
  DEFENSE_PER_100_STORED,
  BANDIT_CAMP_ROAD_RAID,
  GARRISON_RAID_KEEP,
  ROAD_RAID_CHANCE,
  VILLAGE_RAID_CHANCE,
} from '../config/map'
import { storedItems } from './resources'
import { moodRaids } from './villageMoods'
import type { Village } from './villages'

/** The chance (0 to 1) raiders hit this village each time its convoy is due to leave (every 30 minutes). */
export function villageRaidChance(village: Village): number {
  return VILLAGE_RAID_CHANCE * garrisonRaidShare(village) * moodRaids(village)
}

/**
 * The chance (0 to 1) raiders rob a convoy from this village on its trip.
 * The village's mood changes the usual road chance, a bandit camp adds to it,
 * and then the garrisons cut the total. It never goes above 1 (certain).
 */
export function roadRaidChance(village: Village): number {
  const usualChance = ROAD_RAID_CHANCE * moodRaids(village)
  return Math.min(1, (usualChance + banditCampExtra(village)) * garrisonRaidShare(village))
}

/** The chance (0 to 1) this village beats off a raid, from what it has stored: a base chance plus a little per 100 items, up to a limit. */
export function defenseChance(village: Village): number {
  const hundredsStored = Math.floor(storedItems(village.stored, COPPER_PER_STORED_ITEM) / 100)
  return Math.min(DEFENSE_MAX, DEFENSE_BASE + hundredsStored * DEFENSE_PER_100_STORED)
}

/** How much of the raid chance is left after the village's garrisons (each keeps GARRISON_RAID_KEEP of it, so 2 garrisons at 0.8 leave 0.64). */
function garrisonRaidShare(village: Village): number {
  return GARRISON_RAID_KEEP ** village.buildings.garrison
}

/** What a bandit camp on the village's road adds to the road raid chance (0 with no camp). */
function banditCampExtra(village: Village): number {
  return village.banditCamp ? BANDIT_CAMP_ROAD_RAID : 0
}
