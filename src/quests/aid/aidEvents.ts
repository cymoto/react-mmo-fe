/**
 * Which story events an aid quest can meet (n: "no boss/villain events"): an aid quest
 * has no villain, so an event only for some bosses, an event about a villain's minions
 * (one with a "family", see story/forVillain.ts), and an event whose words name the
 * villain ({villain}) all stay out. Everything else can come up, picked as usual.
 */
import { ANY_BOSS } from '../story/forVillain'
import type { StoryEvent } from '../story/types'

/** True when the event suits an aid quest (see the top of this file). Expedition events (sites and hauls) are only for expeditions. */
export const isAidEvent = (event: StoryEvent): boolean => {
  return hasNoVillain(event) && event.site === undefined && event.haulFor === undefined
}

/** True when nothing in the event is about a boss or villain: no bosses list (or only "any"), no family, no {villain}. Expeditions use it too. */
export const hasNoVillain = (event: StoryEvent): boolean => {
  return forAnyBoss(event) && event.family === undefined && !namesTheVillain(event)
}

/** True when the event has no bosses list, or only "any". */
const forAnyBoss = (event: StoryEvent): boolean => {
  return (event.bosses ?? []).every((boss) => boss === ANY_BOSS)
}

/** True when the {villain} blank is anywhere in the event: its text, its choices or what they say. */
const namesTheVillain = (event: StoryEvent): boolean => {
  // JSON.stringify writes the whole event out as one piece of text, so one search covers every part of it.
  return JSON.stringify(event).includes('{villain}')
}
