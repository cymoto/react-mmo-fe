/**
 * Village moods: something going on in a village for a while.
 *
 * - A festival: the village makes 50% more.
 * - A sickness: the village makes half as much.
 * - Grateful: a quest party helped travellers on the road, and word got
 *   around. The village makes 25% more and is raided half as often.
 *
 * Festivals and sicknesses come by themselves now and then (see the world
 * clock). A village has one mood at most; a new one takes the old one's place.
 * Every mood ends at a set time, and then the village is back to normal.
 * The numbers are in src/config/map.ts.
 */
import { VILLAGE_EVENT_CHANCE, VILLAGE_MOODS } from '../config/map'
import type { SeededDice } from '../core/random'
import type { Village } from './villages'

export type MoodKind = keyof typeof VILLAGE_MOODS

export interface VillageMood {
  kind: MoodKind
  /** When it ends, in milliseconds since 1970 (the map's clock). */
  endsAt: number
}

/** The village in a new mood, starting at `now`. */
export function withMood(village: Village, kind: MoodKind, now: number): Village {
  return { ...village, mood: { kind, endsAt: now + VILLAGE_MOODS[kind].lastsMs } }
}

/** How much the mood multiplies what the village makes (1 with no mood, so it changes nothing). */
export function moodOutput(village: Village): number {
  return village.mood ? VILLAGE_MOODS[village.mood.kind].output : 1
}

/** How much the mood multiplies the chance of raids (1 with no mood). */
export function moodRaids(village: Village): number {
  return village.mood ? VILLAGE_MOODS[village.mood.kind].raids : 1
}

/** True when the village's mood is over at this time. */
export function moodIsOver(village: Village, time: number): boolean {
  return village.mood !== null && village.mood.endsAt <= time
}

/**
 * Maybe a festival or a sickness starts (only in a village with no mood). Null when nothing happens.
 * Rolls the dice once to see if anything happens, and once more to pick
 * which (half festival, half sickness). A village already in a mood rolls nothing.
 */
export function rollVillageEvent(village: Village, dice: SeededDice): MoodKind | null {
  if (village.mood !== null || dice.next() >= VILLAGE_EVENT_CHANCE) return null
  return dice.next() < 0.5 ? 'festival' : 'sickness'
}

/** One mood's numbers from the config, read as plain numbers so any of them can be compared with 1. */
interface MoodNumbers {
  name: string
  output: number
  raids: number
}

/** What the mood does, in words for the village panel, like "Festival: makes 50% more for 1h 30m more". */
export function describeMood(mood: VillageMood, now: number): string {
  const numbers: MoodNumbers = VILLAGE_MOODS[mood.kind]
  return `${numbers.name}: ${moodEffects(numbers).join(', ')} for ${timeLeft(mood, now)} more`
}

/** The mood's effects in words, like ["makes 25% more", "raided 50% less often"]. Effects that change nothing are left out. */
function moodEffects(numbers: MoodNumbers): string[] {
  const effects: string[] = []
  if (numbers.output > 1) effects.push(`makes ${percent(numbers.output - 1)} more`)
  if (numbers.output < 1) effects.push(`makes ${percent(1 - numbers.output)} less`)
  if (numbers.raids !== 1) effects.push(`raided ${percent(1 - numbers.raids)} less often`)
  return effects
}

/** The news line when a mood starts, like "Ashford holds a festival." */
export function moodStartLine(village: Village, kind: MoodKind): string {
  if (kind === 'festival') return `${village.name} holds a festival. It makes more for a while.`
  if (kind === 'sickness') return `A sickness spreads in ${village.name}. It makes less for a while.`
  return `Word of your party's kindness reaches ${village.name}. It's grateful for a while.`
}

/** The news line when a mood ends. */
export function moodEndLine(village: Village, kind: MoodKind): string {
  if (kind === 'festival') return `The festival is over in ${village.name}.`
  if (kind === 'sickness') return `The sickness has passed in ${village.name}.`
  return `${village.name} is back to normal.`
}

/** A share as a whole percent, like 0.25 -> "25%". */
function percent(share: number): string {
  return `${Math.round(share * 100)}%`
}

/** How long until the mood ends, like "1h 30m" or "45m", rounded up to the minute. */
function timeLeft(mood: VillageMood, now: number): string {
  const minutes = Math.max(0, Math.ceil((mood.endsAt - now) / 60_000))
  const hours = Math.floor(minutes / 60)
  return hours > 0 ? `${hours}h ${minutes % 60}m` : `${minutes}m`
}
