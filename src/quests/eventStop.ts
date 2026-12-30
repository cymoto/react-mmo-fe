/**
 * Setting up an event stop: every stop of a quest but the last is one story
 * event (the last is the battle, see battleStop.ts).
 *
 * Setting one up takes four steps, each rolling the quest's dice:
 * 1. pick an event the party can meet on this villain's quest (one not met yet, if any are left;
 *    an aid quest meets only events with no boss or villain in them),
 * 2. pick where it happens, among the locations it fits,
 * 3. fill in its words (the party's names, the place, the location's words),
 * 4. keep only the choices this party can take.
 *
 * The dice are rolled in exactly that order. Changing the order would change
 * which events come up for a saved quest, so keep it.
 */
import type { GameState } from '../core/gameState'
import type { ActiveQuest, QuestBetweenStops } from './activeQuest'
import { storyContextFor } from './questContext'
import { composeEvent } from './story/composeEvent'
import { checkCondition } from './story/conditions'
import type { StoryContext } from './story/context'
import { isForVillain, villainOf, type QuestVillain } from './story/forVillain'
import { partyWords } from './story/party'
import { groupOf, pickEvent } from './story/pickEvent'
import { locationsFor, pickLocation } from './story/pickLocation'
import type { ComposedEvent, StoryEvent, StoryLibrary } from './story/types'
import { isAidEvent } from './aid/aidEvents'

/** Picks and sets up the event at the quest's next stop, and moves the quest's dice on. */
export const setUpEventStop = (quest: QuestBetweenStops, state: GameState, library: StoryLibrary): ActiveQuest => {
  const ctx = storyContextFor(quest, state)
  const pool = meetableEvents(library, ctx, villainOf(quest.villain, library), quest.aid !== undefined)
  // Once every scene in the pool has been met, start over, so a short library still fills a quest.
  const usedGroups = freshGroupsLeft(pool, quest.usedGroups) ? quest.usedGroups : []
  // The "!" tells TypeScript these can't be undefined: the loader made sure every event fits a location.
  const piece = pickEvent(pool, usedGroups, villainTagsOf(quest, library), ctx.dice)!
  const location = pickLocation(piece, library.locations, quest.lastLocation, ctx.dice)!
  const words = { ...ctx.words, ...partyWords(ctx) }
  const composed = composeEvent(piece, location, library.rules, words, ctx.dice)
  const event = withChoicesThePartyCanTake(composed, ctx)
  return {
    ...quest,
    event,
    usedGroups: [...usedGroups, event.group],
    lastLocation: location.id,
    seed: ctx.dice.seed,
  }
}

/**
 * The library's events this party could meet right now on this villain's quest (see canMeet), in file order.
 * On an aid quest (`aid`), only the events with no boss or villain in them (see aid/aidEvents.ts).
 */
const meetableEvents = (library: StoryLibrary, ctx: StoryContext, villain: QuestVillain, aid: boolean): StoryEvent[] => {
  return library.events.filter((event) => canMeet(event, ctx, library, villain) && (!aid || isAidEvent(event)))
}

/** The event is on, it's meant for this villain, its "requires" (if any) holds for this party, and it fits some location. */
const canMeet = (event: StoryEvent, ctx: StoryContext, library: StoryLibrary, villain: QuestVillain): boolean => {
  if (event.weight <= 0) return false
  if (!isForVillain(event, villain)) return false
  if (event.requires && !checkCondition(event.requires, ctx)) return false
  return locationsFor(event, library.locations).length > 0
}

/** True while some event's scene hasn't been met yet. Once every one has, scenes start repeating. */
const freshGroupsLeft = (pool: readonly StoryEvent[], usedGroups: readonly string[]): boolean => {
  return pool.some((event) => !usedGroups.includes(groupOf(event)))
}

/** The villain's tags. Events that share one come up more often (see story/pickEvent.ts). */
const villainTagsOf = (quest: QuestBetweenStops, library: StoryLibrary): string[] => {
  return library.villainTags[quest.villain] ?? []
}

/** The event with only the choices whose "requires" (if any) holds for this party, like needing Faith 5. */
const withChoicesThePartyCanTake = (event: ComposedEvent, ctx: StoryContext): ComposedEvent => {
  const choices = event.choices.filter((choice) => !choice.requires || checkCondition(choice.requires, ctx))
  return { ...event, choices }
}
