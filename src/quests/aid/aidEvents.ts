/**
 * Which story events an aid quest can meet (n: "no boss/villain events"): an aid quest
 * has no villain, so an event only for some bosses, an event about a villain's minions
 * (one with a "family", see story/forVillain.ts), and an event whose words name the
 * villain ({villain}) all stay out. Everything else can come up, picked as usual.
 */
import { ANY_BOSS } from '../story/forVillain'
import type { StoryEvent } from '../story/types'

/** True when the event suits an aid quest (see the top of this file). */
export const isAidEvent = (event: StoryEvent): boolean => {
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
