/**
 * Bandit camps: bandits can set up camp on the road between a village and
 * the kingdom. While they're there, that road's convoys are much likelier to
 * be robbed (see roadRaidChance in raids.ts). A camp stays until a quest
 * party clears it: the quest board offers a quest for each camp (see
 * quests/questBoard.ts), and coming home from it clears the camp.
 *
 * The numbers are in src/config/map.ts and src/config/quests.ts.
 */
import { BANDIT_CAMP_CHANCE } from '../../config/map'
import { CAMP_QUEST_NAME } from '../../config/quests'
import { fillBlanks } from '../../quests/story/fillBlanks'
import type { SeededDice } from '../../core/random'
import type { Village } from '../villages'

/**
 * True if bandits set up camp on this village's road now (only where there's no camp yet).
 * A road that already has a camp rolls no dice at all, which keeps the
 * order of rolls (and so saved games) the same.
 */
export const rollBanditCamp = (village: Village, dice: SeededDice): boolean => {
  return !village.banditCamp && dice.next() < BANDIT_CAMP_CHANCE
}

/** The village with its road's camp cleared. */
export const clearedCamp = (village: Village): Village => {
  return { ...village, banditCamp: false }
}

/** What a quest to clear the camp is called: the name in src/quests/kinds/data/campQuests.json, with {village} filled in. */
export const campQuestName = (village: Village): string => {
  return fillBlanks(CAMP_QUEST_NAME, { village: village.name })
}
