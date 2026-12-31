/**
 * Which story events an expedition meets (n):
 * - at every stop but the last: the events with no boss or villain in them (the same ones aid
 *   quests meet, see aid/aidEvents.ts), and the site events (a cave, an old mine...: events with a "site"),
 * - at the last stop: a haul event for the trip's resource (an event with "haulFor"), whose choices
 *   can change the haul.
 * An event whose "expeditionFor" names the trip's resource is forResourceBoost times likelier.
 * Site and haul events are expedition-only: usual and aid quests never meet them.
 */
import type { ResourceKind } from '../../map/resources'
import { hasNoVillain } from '../aid/aidEvents'
import { EXPEDITION_KIND } from '../kinds/questKinds'
import type { StoryEvent, StoryLibrary } from '../story/types'

/** True for a site event or a haul event: only expeditions meet these. */
export const isExpeditionOnly = (event: StoryEvent): boolean => {
  return event.site !== undefined || event.haulFor !== undefined
}

/** The events a trip for this resource can meet before its last stop, each weighed for the resource (in file order). */
export const tripStopEvents = (library: StoryLibrary, resource: ResourceKind): StoryEvent[] => {
  return library.events.filter((event) => hasNoVillain(event) && event.haulFor === undefined).map((event) => weighedFor(event, resource))
}

/** The haul events for this resource, for a trip's last stop (in file order). */
export const haulStopEvents = (library: StoryLibrary, resource: ResourceKind): StoryEvent[] => {
  return library.events.filter((event) => event.haulFor === resource && hasNoVillain(event))
}

/** The event with its weight boosted when its "expeditionFor" names this resource (a copy; the library isn't changed). */
const weighedFor = (event: StoryEvent, resource: ResourceKind): StoryEvent => {
  const boosted = event.expeditionFor?.includes(resource) ?? false
  return boosted ? { ...event, weight: event.weight * EXPEDITION_KIND.forResourceBoost } : event
}
