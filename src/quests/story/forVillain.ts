/**
 * Which events suit which boss.
 *
 * An event can say two things about the bosses it's for (both optional):
 * - "bosses": a list of villain names ("Naeruhn"), villain tags ("dragon"), or "any".
 *   Missing or empty means any boss, so every old event keeps working.
 * - "family": the minion family it's about, like "skeletons", "golems", "drakes"
 *   or "automatons". Each villain lists the families its quests use (in
 *   pieces.json "villainFamilies"); an event with a family only comes up for
 *   villains that use it. So the skeleton herald never meets Dr Warmachine,
 *   who sends automatons instead.
 *
 * An event suits a villain when both fit.
 */
import type { StoryEvent, StoryLibrary } from './types'

/** The word in a bosses list that means every boss. */
export const ANY_BOSS = 'any'

/**
 * The families a villain uses when pieces.json lists none for them. Every
 * villain before families came along fought with skeletons, so that's the default.
 */
export const DEFAULT_FAMILIES: readonly string[] = ['skeletons']

/** What the event picker needs to know about the quest's villain. */
export interface QuestVillain {
  name: string
  /** The villain's tags from pieces.json, like ["undead", "sea"]. */
  tags: readonly string[]
  /** The minion families the villain's quests use. */
  families: readonly string[]
}

/** The named villain's tags and families, looked up in the library. */
export const villainOf = (name: string, library: StoryLibrary): QuestVillain => {
  return {
    name,
    tags: library.villainTags[name] ?? [],
    families: library.villainFamilies[name] ?? DEFAULT_FAMILIES,
  }
}

/** True when the event's bosses list and its family both fit the villain. */
export const isForVillain = (event: StoryEvent, villain: QuestVillain): boolean => {
  return fitsBosses(event.bosses, villain) && fitsFamily(event.family, villain)
}

/** True when there's no list, it says "any", or it names the villain or one of the villain's tags. */
export const fitsBosses = (bosses: readonly string[] | undefined, villain: QuestVillain): boolean => {
  if (!bosses || bosses.length === 0) return true
  return bosses.some((boss) => boss === ANY_BOSS || boss === villain.name || villain.tags.includes(boss))
}

/** True when the event has no family, or the villain's quests use it. */
export const fitsFamily = (family: string | undefined, villain: QuestVillain): boolean => {
  return family === undefined || villain.families.includes(family)
}
