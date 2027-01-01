/**
 * Village moods: something going on in a village for a while.
 *
 * - A festival: the village makes 50% more.
 * - A sickness: the village makes half as much.
 * - Grateful: a quest party helped travellers on the road, and word got
 *   around. The village makes 25% more and is raided half as often.
 *
 * Festivals and sicknesses come by themselves now and then (see the world
 * clock). Hospitals make sicknesses rarer, and community centers make
 * festivals more common (see moodChances). A village has one mood at most; a new one takes the old one's place.
 * Every mood ends at a set time, and then the village is back to normal.
 * The numbers are in src/config/map.ts.
 */
import { percentText } from '../core/percentText'
import { MILLISECONDS_PER_MINUTE, MINUTES_PER_HOUR } from '../core/timeUnits'
import { COMMUNITY_CENTER_FESTIVAL_BOOST, HOSPITAL_SICKNESS_CUT, MOOD_BUILDINGS_COUNTED, VILLAGE_EVENT_CHANCE, VILLAGE_MOODS } from '../config/map'
import type { SeededDice } from '../core/random'
import type { BuildingKind } from './resources'
import type { Village } from './villages'

export type MoodKind = keyof typeof VILLAGE_MOODS

export interface VillageMood {
  kind: MoodKind
  /** When it ends, in milliseconds since 1970 (the map's clock). */
  endsAt: number
}

/** The village in a new mood, starting at `now`. */
export const withMood = (village: Village, kind: MoodKind, now: number): Village => {
  return { ...village, mood: { kind, endsAt: now + VILLAGE_MOODS[kind].lastsMs } }
}

/** How much the mood multiplies what the village makes (1 with no mood, so it changes nothing). */
export const moodOutput = (village: Village): number => {
  return village.mood ? VILLAGE_MOODS[village.mood.kind].output : 1
}

/** How much the mood multiplies the chance of raids (1 with no mood). */
export const moodRaids = (village: Village): number => {
  return village.mood ? VILLAGE_MOODS[village.mood.kind].raids : 1
}

/** True when the village's mood is over at this time. */
export const moodIsOver = (village: Village, time: number): boolean => {
  return village.mood !== null && village.mood.endsAt <= time
}

/** The chance of a festival and of a sickness each time the village's convoy is due (when it's in no mood). */
export interface MoodChances {
  festival: number
  sickness: number
}

/**
 * The chance of each mood in this village. With no hospital or community center,
 * each is half of VILLAGE_EVENT_CHANCE. Each hospital takes HOSPITAL_SICKNESS_CUT
 * (5%) off the sickness's half, and each community center adds
 * COMMUNITY_CENTER_FESTIVAL_BOOST (5%) to the festival's half, counting at most
 * MOOD_BUILDINGS_COUNTED (10) of each.
 * For example, 4 community centers: festival = 0.025 x (1 + 0.05 x 4) = 0.03.
 */
export const moodChances = (village: Village): MoodChances => {
  const half = VILLAGE_EVENT_CHANCE / 2
  return {
    festival: half * (1 + COMMUNITY_CENTER_FESTIVAL_BOOST * countedBuildings(village, 'communityCenter')),
    sickness: half * (1 - HOSPITAL_SICKNESS_CUT * countedBuildings(village, 'hospital')),
  }
}

/** How many of this building count toward the mood chances: what the village has, at most MOOD_BUILDINGS_COUNTED (a missing count is 0). */
const countedBuildings = (village: Village, kind: BuildingKind): number => {
  return Math.min(village.buildings[kind] ?? 0, MOOD_BUILDINGS_COUNTED)
}

/**
 * Maybe a festival or a sickness starts (only in a village with no mood). Null when nothing happens.
 * Rolls the dice once to see if anything happens (festival chance + sickness chance),
 * and once more to pick which, each in proportion to its chance. With no hospital or
 * community center that's exactly the old roll: VILLAGE_EVENT_CHANCE, then half and half.
 * A village already in a mood rolls nothing.
 */
export const rollVillageEvent = (village: Village, dice: SeededDice): MoodKind | null => {
  if (village.mood !== null) return null
  const chances = moodChances(village)
  const anyMood = chances.festival + chances.sickness
  if (dice.next() >= anyMood) return null
  return dice.next() < chances.festival / anyMood ? 'festival' : 'sickness'
}

/** One mood's numbers from the config, read as plain numbers so any of them can be compared with 1. */
interface MoodNumbers {
  name: string
  output: number
  raids: number
}

/** What the mood does, in words for the village panel, like "Festival: makes 50% more for 1h 30m more". */
export const describeMood = (mood: VillageMood, now: number): string => {
  const numbers: MoodNumbers = VILLAGE_MOODS[mood.kind]
  return `${numbers.name}: ${moodEffects(numbers).join(', ')} for ${timeLeft(mood, now)} more`
}

/** The mood's effects in words, like ["makes 25% more", "raided 50% less often"]. Effects that change nothing are left out. */
const moodEffects = (numbers: MoodNumbers): string[] => {
  const effects: string[] = []
  if (numbers.output > 1) effects.push(`makes ${percentText(numbers.output - 1)} more`)
  if (numbers.output < 1) effects.push(`makes ${percentText(1 - numbers.output)} less`)
  if (numbers.raids !== 1) effects.push(`raided ${percentText(1 - numbers.raids)} less often`)
  return effects
}

/** The news line when a mood starts, like "Ashford holds a festival." */
export const moodStartLine = (village: Village, kind: MoodKind): string => {
  if (kind === 'festival') return `${village.name} holds a festival. It makes more for a while.`
  if (kind === 'sickness') return `A sickness spreads in ${village.name}. It makes less for a while.`
  return `Word of your party's kindness reaches ${village.name}. It's grateful for a while.`
}

/** The news line when a mood ends. */
export const moodEndLine = (village: Village, kind: MoodKind): string => {
  if (kind === 'festival') return `The festival is over in ${village.name}.`
  if (kind === 'sickness') return `The sickness has passed in ${village.name}.`
  return `${village.name} is back to normal.`
}

/** How long until the mood ends, like "1h 30m" or "45m", rounded up to the minute. */
const timeLeft = (mood: VillageMood, now: number): string => {
  // "|| 0" turns NaN (a time that isn't a number) into 0, as Math.max(0, NaN) would still be NaN.
  const minutes = Math.max(0, Math.ceil((mood.endsAt - now) / MILLISECONDS_PER_MINUTE) || 0)
  const hours = Math.floor(minutes / MINUTES_PER_HOUR)
  return hours > 0 ? `${hours}h ${minutes % MINUTES_PER_HOUR}m` : `${minutes}m`
}
