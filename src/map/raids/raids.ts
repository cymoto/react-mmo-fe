/**
 * Raids: raiders can hit a village (each time its convoy is due to leave, every 30 minutes) or a convoy on its road.
 *
 * - A garrison makes both less likely: each of its levels keeps only 80% of the chance.
 *   A grateful village is raided less too (see map/villageMoods.ts), and a
 *   bandit camp on a road makes its convoys much likelier to be robbed (see banditCamps.ts).
 * - When a village is raided, its troops at home may beat the raiders off by
 *   themselves (defenseChance below). If they don't, the player fights it
 *   out in a battle (see fights.ts). A village with no troops loses everything it had stored.
 * - A convoy with no troops that's robbed loses its whole load. A convoy with
 *   troops is held up instead, and the player fights it out (see the world clock).
 *
 * What a village has stored no longer helps it beat off a raid: only troops do.
 * The numbers are in src/config/map.ts and src/config/garrison.ts.
 */
import { AUTO_DEFENSE_MAX, AUTO_DEFENSE_PER_LEVEL, AUTO_DEFENSE_PER_TROOP, GARRISON_LEVEL_RAID_KEEP } from '../../config/garrison'
import { BANDIT_CAMP_ROAD_RAID, ROAD_RAID_CHANCE, VILLAGE_RAID_CHANCE } from '../../config/map'
import { TROOP_KINDS } from '../../config/troops'
import { garrisonLevel } from '../garrison/garrison'
import { moodRaids } from '../villageMoods'
import type { Village } from '../villages'

/** The chance (0 to 1) raiders hit this village each time its convoy is due to leave (every 30 minutes). */
export const villageRaidChance = (village: Village): number => {
  return VILLAGE_RAID_CHANCE * garrisonRaidShare(village) * moodRaids(village)
}

/**
 * The chance (0 to 1) raiders go for a convoy from this village on its trip.
 * The village's mood changes the usual road chance, a bandit camp adds to it,
 * and then the garrison cuts the total. It never goes above 1 (certain).
 */
export const roadRaidChance = (village: Village): number => {
  const usualChance = ROAD_RAID_CHANCE * moodRaids(village)
  return Math.min(1, (usualChance + banditCampExtra(village)) * garrisonRaidShare(village))
}

/**
 * The chance (0 to 1) this village's troops at home beat off a raid by
 * themselves, with no battle. Each troop adds its kind's share, then each
 * garrison level above 1 makes that bigger, up to a limit. No troops, no chance.
 */
export const defenseChance = (village: Village): number => {
  const troopShare = TROOP_KINDS.reduce((total, kind) => total + village.troops[kind] * AUTO_DEFENSE_PER_TROOP[kind], 0)
  const levelsAboveFirst = Math.max(0, garrisonLevel(village) - 1)
  return Math.min(AUTO_DEFENSE_MAX, troopShare * (1 + AUTO_DEFENSE_PER_LEVEL * levelsAboveFirst))
}

/** How much of the raid chance is left after the garrison (each level keeps GARRISON_LEVEL_RAID_KEEP of it, so level 2 at 0.8 leaves 0.64). */
const garrisonRaidShare = (village: Village): number => {
  return GARRISON_LEVEL_RAID_KEEP ** garrisonLevel(village)
}

/** What a bandit camp on the village's road adds to the road raid chance (0 with no camp). */
const banditCampExtra = (village: Village): number => {
  return village.banditCamp ? BANDIT_CAMP_ROAD_RAID : 0
}
