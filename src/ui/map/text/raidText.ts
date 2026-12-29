/**
 * The raid lines on a village's panels: how likely a raid is, and, once the
 * village has a garrison, how often its troops beat one off by themselves.
 * The chances come from src/map/raids/raids.ts; this only puts them into words.
 */
import { defenseChance, roadRaidChance, villageRaidChance } from '../../../map/raids/raids'
import type { Village } from '../../../map/villages'
import { formatPercent } from '../../shared/text/wording'

/** For a village with no garrison: the raid chances, and what a raid does with no troops to stop it. */
export const unguardedRaidText = (village: Village): string => {
  return (
    `Raid chance: ${formatPercent(villageRaidChance(village))} each time its convoy leaves, ${formatPercent(roadRaidChance(village))} for each convoy. ` +
    'With no troops, a raid takes everything stored here and a robbed convoy loses its load. A garrison can hire troops to stop them.'
  )
}

/** For a village with a garrison: the raid chances on the village and on each convoy. */
export const garrisonRaidText = (village: Village): string => {
  return `Raid chance: ${formatPercent(villageRaidChance(village))} on the village each time its convoy leaves, ${formatPercent(roadRaidChance(village))} for each convoy.`
}

/** How often the troops at home beat off a raid without the player, and what happens when they don't. */
export const defenseText = (village: Village): string => {
  return `The troops at home beat off a raid by themselves ${formatPercent(defenseChance(village))} of the time. Otherwise you fight it from your Mail.`
}
