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
import type { ComposedEvent, StoryChoice, StoryEvent, StoryLibrary } from './story/types'
import { isAidEvent } from './aid/aidEvents'
import { isExpeditionOnly } from './expeditions/expeditionEvents'

/** Picks and sets up the event at the quest's next stop, and moves the quest's dice on. */
export const setUpEventStop = (quest: QuestBetweenStops, state: GameState, library: StoryLibrary): ActiveQuest => {
  const villain = villainOf(quest.villain, library)
  const pool = (ctx: StoryContext) => meetableEvents(library, ctx, villain, quest.aid !== undefined)
  const stop = composeStop(quest, state, library, pool)
  const event = withChoicesThePartyCanTake(stop.composed, stop.ctx)
  return { ...quest, event, usedGroups: stop.usedGroups, lastLocation: stop.location, seed: stop.ctx.dice.seed }
}

/** An event stop picked and composed (steps 1 to 3 above), before the party's checks take any choices out. */
export interface ComposedStop {
  /** The working story context: its dice have rolled for the pick, so keep using them and save their seed after. */
  ctx: StoryContext
  /** The event in its place, with every choice it has (filter them with withChoicesThePartyCanTake). */
  composed: ComposedEvent
  /** The twin groups met, this one included. */
  usedGroups: string[]
  /** The location's id. */
  location: string
}

/**
 * Steps 1 to 3 above, from the events `poolFor` gives for the stop's context (any kind of quest can
 * hand in its own pool: an expedition does, see expeditions/expeditionStops.ts).
 */
export const composeStop = (quest: QuestBetweenStops, state: GameState, library: StoryLibrary, poolFor: (ctx: StoryContext) => StoryEvent[]): ComposedStop => {
  const ctx = storyContextFor(quest, state)
  const pool = poolFor(ctx)
  // Once every scene in the pool has been met, start over, so a short library still fills a quest.
  const usedGroups = freshGroupsLeft(pool, quest.usedGroups) ? quest.usedGroups : []
  // The "!" tells TypeScript these can't be undefined: the loader made sure every event fits a location.
  const piece = pickEvent(pool, usedGroups, villainTagsOf(quest, library), ctx.dice)!
  const location = pickLocation(piece, library.locations, quest.lastLocation, ctx.dice)!
  const words = { ...ctx.words, ...partyWords(ctx) }
  const composed = composeEvent(piece, location, library.rules, words, ctx.dice)
  return { ctx, composed, usedGroups: [...usedGroups, composed.group], location: location.id }
}

/**
 * The library's events this party could meet right now on this villain's quest (see canMeet), in file order.
 * On an aid quest (`aid`), only the events with no boss or villain in them (see aid/aidEvents.ts).
 * Expedition events (sites and hauls) never come up here: only expeditions meet them.
 */
const meetableEvents = (library: StoryLibrary, ctx: StoryContext, villain: QuestVillain, aid: boolean): StoryEvent[] => {
  // isExpeditionOnly comes before canMeet, so an expedition event's "requires" never rolls the dice here.
  return library.events.filter((event) => isForVillain(event, villain) && !isExpeditionOnly(event) && canMeet(event, ctx, library) && (!aid || isAidEvent(event)))
}

/** The event is on, its "requires" (if any) holds for this party, and it fits some location. */
export const canMeet = (event: StoryEvent, ctx: StoryContext, library: StoryLibrary): boolean => {
  if (event.weight <= 0) return false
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
export const withChoicesThePartyCanTake = (event: ComposedEvent, ctx: StoryContext): ComposedEvent => {
  return { ...event, choices: choicesThePartyCanTake(event.choices, ctx) }
}

/** Only the choices whose "requires" (if any) holds for this party. */
export const choicesThePartyCanTake = (choices: readonly StoryChoice[], ctx: StoryContext): StoryChoice[] => {
  return choices.filter((choice) => !choice.requires || checkCondition(choice.requires, ctx))
}
