/**
 * Setting up an expedition's stops (n). Every stop is a story event, picked as on any quest
 * (see composeStop in ../eventStop.ts) but from the expedition's own events (see expeditionEvents.ts):
 * the last stop is a haul event for the trip's resource.
 *
 * At a site event (a cave, an old mine...), what's inside is rolled in secret (see expeditionSites.ts),
 * a wise party reads a hint of it in the event's setup line, and "Leave it" is always the last choice.
 * After scouting, "Continue" shows the same site again (showSiteAgain), where the choices that
 * need { "scouted": true } now show.
 *
 * Every roll uses the trip's own dice, and the moved-on seed is saved.
 */
import type { GameState } from '../../core/gameState'
import type { ActiveQuest, QuestBetweenStops } from '../activeQuest'
import { canMeet, choicesThePartyCanTake, composeStop } from '../eventStop'
import { EXPEDITION_KIND } from '../kinds/questKinds'
import { storyContextFor } from '../questContext'
import { scoutLine } from '../story/consequences/expeditionConsequences'
import type { StoryContext } from '../story/context'
import { bestAt, partyMembers } from '../story/party'
import type { StoryChoice, StoryEvent, StoryLibrary } from '../story/types'
import { haulStopEvents, tripStopEvents } from './expeditionEvents'
import { rollSite, siteHint } from './expeditionSites'
import type { ExpeditionRun } from './expeditionTypes'

/** The expedition at its next stop (quest.stopsDone counts the stops behind it): an event, the last one a haul event. */
export const setUpExpeditionStop = (quest: QuestBetweenStops, state: GameState, library: StoryLibrary): ActiveQuest => {
  const expedition = quest.expedition!
  const events = isLastStop(quest) ? haulOrTripEvents(library, expedition) : tripStopEvents(library, expedition.resource)
  const stop = composeStop(quest, state, library, (ctx) => events.filter((event) => canMeet(event, ctx, library)))
  // The site is rolled after the pick, with the same dice; the choices are checked once the run knows the new site.
  const site = rollSite(pieceOf(stop.composed.piece, library), stop.ctx.dice)
  const atStop: ExpeditionRun = { ...expedition, site, scouted: false, fight: null, again: false, siteChoices: site ? stop.composed.choices : [] }
  stop.ctx.run.expedition = atStop
  const choices = choicesThePartyCanTake(stop.composed.choices, stop.ctx)
  const setup = [stop.composed.setup, site ? siteHint(site, bestWisdom(stop.ctx)) : ''].filter((line) => line !== '').join(' ')
  const event = { ...stop.composed, setup, choices: site ? withLeaveIt(choices) : choices }
  return { ...quest, event, expedition: atStop, usedGroups: stop.usedGroups, lastLocation: stop.location, seed: stop.ctx.dice.seed }
}

/**
 * The same site again, after scouting: its choices checked again (now the ones that need
 * { "scouted": true } show), "Leave it" last, and the setup line saying exactly what's inside.
 */
export const showSiteAgain = (quest: ActiveQuest, state: GameState): ActiveQuest => {
  const expedition: ExpeditionRun = { ...quest.expedition!, again: false }
  const ctx = storyContextFor({ ...quest, expedition }, state)
  const choices = choicesThePartyCanTake(expedition.siteChoices, ctx)
  const setup = expedition.site ? scoutLine(expedition.site) : quest.event.setup
  const event = { ...quest.event, setup, choices: withLeaveIt(choices) }
  return { ...quest, event, expedition, outcome: null, seed: ctx.dice.seed }
}

/** True at a trip's last stop, the haul event. */
const isLastStop = (quest: QuestBetweenStops): boolean => {
  return quest.stopsDone >= quest.stops - 1
}

/** The resource's haul events, or (if the library has none) the usual trip events, so the trip still has a last stop. */
const haulOrTripEvents = (library: StoryLibrary, expedition: ExpeditionRun): StoryEvent[] => {
  const hauls = haulStopEvents(library, expedition.resource)
  return hauls.length > 0 ? hauls : tripStopEvents(library, expedition.resource)
}

/** The library's event with this id (the composed event keeps only its id). */
const pieceOf = (id: string, library: StoryLibrary): StoryEvent => {
  // The composed event was made from one of the library's events, so "!" is safe.
  return library.events.find((event) => event.id === id)!
}

/** The party's best Wisdom (with amulets and the quest's bonuses), or 0 for nobody. */
const bestWisdom = (ctx: StoryContext): number => {
  return bestAt(partyMembers(ctx), 'wisdom')?.stats.wisdom ?? 0
}

/** The choices with "Leave it" last, unless one of them already leaves (like the shared "Leave it be" a discovery gets). */
const withLeaveIt = (choices: StoryChoice[]): StoryChoice[] => {
  const leavesAlready = choices.some((choice) => choice.tags?.[0] === 'leave')
  return leavesAlready ? choices : [...choices, leaveItChoice()]
}

/** "Leave it": always the last choice at a site, and it changes nothing (n). Its words are in expeditions.json. */
export const leaveItChoice = (): StoryChoice => {
  return { label: EXPEDITION_KIND.leaveIt.label, tags: ['leave'], chosen: [EXPEDITION_KIND.leaveIt.text] }
}
