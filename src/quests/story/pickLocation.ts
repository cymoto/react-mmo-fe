/**
 * Picking where a quest stop happens, among the locations its event fits.
 * The location the last stop used counts for less, so a quest moves around.
 */
import { LOCATION_REPEAT_CUT } from '../../config/quests'
import type { SeededDice } from '../../core/random'
import { fitsTags } from './tagMatch'
import type { Location, StoryEvent } from './types'
import { pickWeighted } from './weightedPick'

/** The locations whose tags fit what the event needs and forbids. */
export const locationsFor = (event: StoryEvent, locations: readonly Location[]): Location[] => {
  return locations.filter((location) => fitsTags(location.tags, event.needs, event.forbids))
}

/** One location the event fits, or undefined if none fits. */
export const pickLocation = (
  event: StoryEvent,
  locations: readonly Location[],
  lastLocation: string | null,
  dice: SeededDice,
): Location | undefined => {
  const fitting = locationsFor(event, locations)
  const cutRepeat = (location: Location) => location.weight * (location.id === lastLocation ? LOCATION_REPEAT_CUT : 1)
  return pickWeighted(fitting, cutRepeat, dice)
}
