/**
 * Picking which event a quest stop gets.
 *
 * Every event the party hasn't met yet gets a share equal to its weight,
 * three times bigger if it fits the quest's villain. One roll picks one.
 */
import type { SeededDice } from '../../core/random'
import type { StoryEvent } from './types'
import { pickWeighted } from './weightedPick'

/** How much likelier an event is when it shares a tag with the villain (Quest's story.generator.fitBoost). */
export const VILLAIN_FIT_BOOST = 3

/** The event's twin group, or its own id when it has no twins. A quest meets each group once. */
export function groupOf(event: StoryEvent): string {
  return event.twin ?? event.id
}

/** VILLAIN_FIT_BOOST when the event's tags (or the location tags it needs) share one with the villain, else 1. */
export function villainFit(event: StoryEvent, villainTags: readonly string[]): number {
  const shares = [...event.tags, ...event.needs].some((tag) => villainTags.includes(tag))
  return shares ? VILLAIN_FIT_BOOST : 1
}

/** One event whose group hasn't been used yet, or undefined if there's none left. */
export function pickEvent(
  pool: readonly StoryEvent[],
  usedGroups: readonly string[],
  villainTags: readonly string[],
  dice: SeededDice,
): StoryEvent | undefined {
  const fresh = pool.filter((event) => !usedGroups.includes(groupOf(event)))
  return pickWeighted(fresh, (event) => event.weight * villainFit(event, villainTags), dice)
}
