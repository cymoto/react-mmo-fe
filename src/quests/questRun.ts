/**
 * Playing a quest: start it with a party, make a choice at each stop, and come home.
 *
 * A quest is a few stops in a row. Each stop but the last is one random
 * story event: you pick a choice, read what happened, then continue. The
 * last stop is a grid battle against the quest's villain. After it the
 * party comes home with the reward, unless everyone has fallen.
 *
 * Every roll on a quest uses the quest's own seeded dice, and the dice's
 * seed is saved in the quest after each step.
 *
 * Each stage lives in its own file, and this file gathers them so the rest of
 * the game can import everything about playing a quest from one place:
 *
 *   activeQuest.ts    what a quest under way looks like (plain data that saves)
 *   questStart.ts     starting: check the party, take the supplies, set up stop 1
 *   eventStop.ts      setting up an event stop: pick the event, the place, the words
 *   questChoices.ts   picking a choice at an event stop, and each choice's odds
 *   battleStop.ts     the battle at the last stop
 *   questContinue.ts  "Continue": on to the next stop, the battle, or home
 *   comingHome.ts     the end: reward, experience, loot and news for the villages
 *   aid/              aid quests: carry food and medicine to a kingdom in need (see aid/aidQuest.ts)
 */

// "export ... from" passes these on from the files that define them.
export type { ActiveQuest, QuestResult } from './activeQuest'
export { isOnQuest } from './activeQuest'
export { startQuest } from './questStart'
export { pickChoice, choiceOddsAt } from './questChoices'
export { continueQuest } from './questContinue'

// These numbers live in the config files (src/config/), so they're easy to change.
export { MAX_PARTY, LOOT_CHANCE } from '../config/quests'
