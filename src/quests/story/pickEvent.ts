/**
 * Picking which event a quest stop gets.
 *
 * Every event the party hasn't met yet gets a share equal to its weight,
 * three times bigger if it fits the quest's villain, and six times bigger if
 * it's a follow-up: an event that only comes after an earlier choice (it
 * "requires" a tag that choice gave, like the wolves you fed coming back).
 * Follow-ups can only be met once their tag is there, so this makes them
 * likely to turn up later in the quest. One roll picks one.
 */
import type { SeededDice } from '../../core/random'
import { innerConditions } from './conditions'
import type { Condition, StoryEvent } from './types'
import { pickWeighted } from './weightedPick'

/** How much likelier an event is when it shares a tag with the villain (Quest's story.generator.fitBoost). */
export const VILLAIN_FIT_BOOST = 3

/** How much likelier a follow-up event is (one that needs a tag an earlier choice gave). */
export const FOLLOW_UP_BOOST = 6

/** FOLLOW_UP_BOOST for an event that needs a quest tag (anywhere in its "requires"), else 1. */
export const followUpBoost = (event: StoryEvent): number => {
  return event.requires && needsTag(event.requires) ? FOLLOW_UP_BOOST : 1
}

/** True if the condition, or any condition inside its all / any / not, is a hasTag check. */
const needsTag = (condition: Condition): boolean => {
  if (typeof condition !== 'string' && 'hasTag' in condition) return true
  return innerConditions(condition).some(needsTag)
}

/** The event's twin group, or its own id when it has no twins. A quest meets each group once. */
export const groupOf = (event: StoryEvent): string => {
  return event.twin ?? event.id
}

/** VILLAIN_FIT_BOOST when the event's tags (or the location tags it needs) share one with the villain, else 1. */
export const villainFit = (event: StoryEvent, villainTags: readonly string[]): number => {
  const shares = [...event.tags, ...event.needs].some((tag) => villainTags.includes(tag))
  return shares ? VILLAIN_FIT_BOOST : 1
}

/** One event whose group hasn't been used yet, or undefined if there's none left. */
export const pickEvent = (
  pool: readonly StoryEvent[],
  usedGroups: readonly string[],
  villainTags: readonly string[],
  dice: SeededDice,
): StoryEvent | undefined => {
  const fresh = pool.filter((event) => !usedGroups.includes(groupOf(event)))
  return pickWeighted(fresh, (event) => pickWeightOf(event, villainTags), dice)
}

/** How big a share an event gets in the pick: its weight, times the villain boost, times the follow-up boost. */
export const pickWeightOf = (event: StoryEvent, villainTags: readonly string[]): number => {
  return event.weight * villainFit(event, villainTags) * followUpBoost(event)
}
