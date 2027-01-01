/**
 * Expeditions (n): trips out for one resource, read from data/expeditions.json.
 *
 * The file says how long a trip is, what it brings home for each resource, how each risk
 * (low, medium, high) changes the haul and the enemies, what can be inside a site (a dragon,
 * ghosts, bandits, nothing at all), and the words the party's Wisdom turns into a hint.
 * The rules that use it are in ../expeditions/ (see expeditions/expeditionTypes.ts for the list).
 */
import { ENEMIES, isEnemyKind } from '../../config/enemies'
import { didYouMean } from '../../contentCheck/wordHints'
import { RESOURCE_KINDS, type ResourceKind } from '../../map/resources'
import { isFields, JsonReader, type Fields, type Where } from './jsonReader'

/** The file's name, as its mistakes name it. */
const FILE = 'expeditions.json'

/** The risks a trip can have, from safest to riskiest (the board rolls one for each card). */
export const EXPEDITION_RISKS = ['low', 'medium', 'high'] as const
export type ExpeditionRisk = (typeof EXPEDITION_RISKS)[number]

/** One risk: the words on the card, how many times the haul it brings, and how tough its enemies are. */
export interface RiskData {
  label: string
  haulTimes: number
  challengeRating: number
}

/** One resource's trip: the title on its card, how much each stop brings home, and the line a scouting party's letter gives about it. */
export interface ResourceTripData {
  title: string
  haulPerStop: number
  /** One line about the place, for the letter a scouting party sends when it gets back (n: no AI text; see quests/expeditions/scouting/). */
  scoutingLine: string
}

/** One kind of enemy that may be inside a site: between `min` and `max` of them (rolled), each written the same way. */
export interface InsideEnemy {
  kind: string
  min: number
  max: number
  name?: string
  hpPercent?: number
  attackPercent?: number
}

/** What a site can hold, like "dragon": who you'd fight, the Wisdom hint, the haul bonus for winning, and the enemies. */
export interface InsideData {
  /** Who the party fights, for the lines after the battle, like "the fire drakes". */
  foe: string
  /** The hint a wise party (Wisdom `wisdom.hint` or more) reads in the event. */
  hint: string
  /** The haul goes up by this percent when the party beats what's inside (or, if nothing is, just goes in). Sneaking past gets half. */
  bonusPercent: number
  enemies: InsideEnemy[]
}

/** The words for "roughly how many": up to `atMost` enemies are `words`, like "a few". */
export interface RoughCount {
  atMost: number
  words: string
}

/** Everything in expeditions.json, checked. */
export interface ExpeditionKind {
  /** A trip has between min and max stops; the last is the haul event. */
  stops: { min: number; max: number }
  /** Experience each party member gets for each stop, when the trip comes home. */
  experiencePerStop: number
  /** An event whose "expeditionFor" names the trip's resource is this many times likelier. */
  forResourceBoost: number
  /** The haul goes up by this percent for a won fight that names no bonus of its own (a site's own bonus is in "insides"). */
  fightBonusPercent: number
  /** The party's best Wisdom that shows a hint of what's inside a site, and that also shows roughly how many. */
  wisdom: { hint: number; count: number }
  risks: Record<ExpeditionRisk, RiskData>
  resources: Record<ResourceKind, ResourceTripData>
  insides: Record<string, InsideData>
  roughCounts: RoughCount[]
  /** The choice every site gets at the end, which changes nothing. */
  leaveIt: { label: string; text: string }
}

/** Reads expeditions.json (as loaded JSON): the settings with safe values, and every mistake in plain words. */
export const readExpeditions = (raw: unknown): { kind: ExpeditionKind; problems: string[] } => {
  const reader = new JsonReader(FILE)
  const file = reader.object(raw, [], 'needs to be an object { ... }.')
  reader.onlyFields(file, ['stops', 'experiencePerStop', 'forResourceBoost', 'fightBonusPercent', 'wisdom', 'risks', 'resources', 'insides', 'roughCounts', 'leaveIt'], [])
  const kind: ExpeditionKind = {
    stops: readStops(reader, file),
    experiencePerStop: reader.number(file, 'experiencePerStop', [], { whole: true, atLeast: 0 }),
    forResourceBoost: reader.number(file, 'forResourceBoost', [], { atLeast: 0 }),
    fightBonusPercent: reader.number(file, 'fightBonusPercent', [], { atLeast: 0 }),
    wisdom: readWisdom(reader, file),
    risks: readEach(reader, file, 'risks', EXPEDITION_RISKS, readRisk),
    resources: readEach(reader, file, 'resources', RESOURCE_KINDS, readResource),
    insides: readInsides(reader, file),
    roughCounts: readRoughCounts(reader, file),
    leaveIt: readLeaveIt(reader, file),
  }
  return { kind, problems: reader.problems }
}

/** The fewest and most stops, and a mistake if the fewest is more than the most. */
const readStops = (reader: JsonReader, file: Fields): ExpeditionKind['stops'] => {
  const where = ['stops']
  const stops = reader.objectField(file, 'stops', [])
  reader.onlyFields(stops, ['min', 'max'], where)
  const min = reader.number(stops, 'min', where, { whole: true, atLeast: 1 })
  const max = reader.number(stops, 'max', where, { whole: true, atLeast: 1 })
  if (max < min) reader.note(where, `"max" needs to be at least "min" (${min}).`)
  return { min, max }
}

/** The two Wisdom thresholds. */
const readWisdom = (reader: JsonReader, file: Fields): ExpeditionKind['wisdom'] => {
  const where = ['wisdom']
  const wisdom = reader.objectField(file, 'wisdom', [])
  reader.onlyFields(wisdom, ['hint', 'count'], where)
  return { hint: reader.number(wisdom, 'hint', where, { atLeast: 0 }), count: reader.number(wisdom, 'count', where, { atLeast: 0 }) }
}

/**
 * An object with exactly these keys (like the three risks), each read by `readOne`. A missing key is a
 * mistake (and gets readOne's safe value from an empty object); an unknown key is a mistake too.
 */
const readEach = <K extends string, T>(reader: JsonReader, file: Fields, field: string, keys: readonly K[], readOne: (reader: JsonReader, fields: Fields, where: Where) => T): Record<K, T> => {
  const where = [field]
  const all = reader.objectField(file, field, [])
  reader.onlyFields(all, keys, where)
  // "as" tells TypeScript the object will hold every key by the end of the loop.
  const result = {} as Record<K, T>
  for (const key of keys) {
    if (all[key] === undefined) reader.note(where, `"${key}" is missing.`)
    result[key] = readOne(reader, isFields(all[key]) ? all[key] : {}, [...where, key])
  }
  return result
}

/** One risk's label, haul times and challenge rating. */
const readRisk = (reader: JsonReader, risk: Fields, where: Where): RiskData => {
  reader.onlyFields(risk, ['label', 'haulTimes', 'challengeRating'], where)
  return {
    label: reader.text(risk, 'label', where),
    haulTimes: reader.number(risk, 'haulTimes', where, { atLeast: 0 }),
    challengeRating: reader.number(risk, 'challengeRating', where, { whole: true, atLeast: 1 }),
  }
}

/** One resource's title, haul per stop and scouting line. */
const readResource = (reader: JsonReader, resource: Fields, where: Where): ResourceTripData => {
  reader.onlyFields(resource, ['title', 'haulPerStop', 'scoutingLine'], where)
  return {
    title: reader.text(resource, 'title', where),
    haulPerStop: reader.number(resource, 'haulPerStop', where, { whole: true, atLeast: 0 }),
    scoutingLine: reader.text(resource, 'scoutingLine', where),
  }
}

/** Every kind of thing a site can hold, by its name (any name works; events name them in "site"). */
const readInsides = (reader: JsonReader, file: Fields): Record<string, InsideData> => {
  const where = ['insides']
  const insides = reader.objectField(file, 'insides', [])
  const result: Record<string, InsideData> = {}
  for (const [name, raw] of Object.entries(insides)) result[name] = readInside(reader, reader.object(raw, [...where, name], 'needs to be an object { ... }.'), [...where, name])
  return result
}

/** One thing a site can hold: its foe's name, hint, bonus and enemies. */
const readInside = (reader: JsonReader, inside: Fields, where: Where): InsideData => {
  reader.onlyFields(inside, ['foe', 'hint', 'bonusPercent', 'enemies'], where)
  return {
    foe: reader.text(inside, 'foe', where),
    hint: reader.text(inside, 'hint', where),
    bonusPercent: reader.number(inside, 'bonusPercent', where, { atLeast: 0 }),
    enemies: reader.list(inside, 'enemies', where).map((enemy, index) => readInsideEnemy(reader, enemy, [...where, `enemy ${index + 1}`])),
  }
}

/** One enemy line: a known kind, a count (a number, a [least, most] pair, or left out for 1), and how it's written. */
const readInsideEnemy = (reader: JsonReader, raw: unknown, where: Where): InsideEnemy => {
  const enemy = reader.object(raw, where, 'needs to be an object like { "kind": "wraith", "count": [2, 3] }.')
  reader.onlyFields(enemy, ['kind', 'count', 'name', 'hpPercent', 'attackPercent'], where)
  const kind = reader.text(enemy, 'kind', where)
  if (kind !== '' && !isEnemyKind(kind)) reader.note(where, `unknown enemy kind "${kind}"${didYouMean(kind, Object.keys(ENEMIES))}; allowed: any enemy kind in src/config/enemies.ts.`)
  const { min, max } = readCount(reader, enemy.count, where)
  const name = reader.optionalText(enemy, 'name', where)
  const hpPercent = reader.optionalNumber(enemy, 'hpPercent', where, { atLeast: -99 })
  const attackPercent = reader.optionalNumber(enemy, 'attackPercent', where, { atLeast: -100 })
  return { kind, min, max, ...(name !== undefined && { name }), ...(hpPercent !== undefined && { hpPercent }), ...(attackPercent !== undefined && { attackPercent }) }
}

/** A count: left out is 1, a whole number is that many, and [least, most] is rolled between them. */
const readCount = (reader: JsonReader, count: unknown, where: Where): { min: number; max: number } => {
  if (count === undefined) return { min: 1, max: 1 }
  if (isWholeCount(count)) return { min: count, max: count }
  if (Array.isArray(count) && count.length === 2 && isWholeCount(count[0]) && isWholeCount(count[1]) && count[0] <= count[1]) return { min: count[0], max: count[1] }
  reader.note(where, '"count" needs a whole number, or a least and a most like [1, 3] (the least first).')
  return { min: 1, max: 1 }
}

/** True for a whole number of 0 or more. */
const isWholeCount = (value: unknown): value is number => {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0
}

/** The words for roughly how many, each `atMost` bigger than the last. */
const readRoughCounts = (reader: JsonReader, file: Fields): RoughCount[] => {
  const where = ['roughCounts']
  const counts = reader.list(file, 'roughCounts', []).map((raw, index) => {
    const at = [...where, `count ${index + 1}`]
    const count = reader.object(raw, at, 'needs to be an object like { "atMost": 3, "words": "a few" }.')
    reader.onlyFields(count, ['atMost', 'words'], at)
    return { atMost: reader.number(count, 'atMost', at, { whole: true, atLeast: 1 }), words: reader.text(count, 'words', at) }
  })
  const inOrder = counts.every((count, index) => index === 0 || count.atMost > counts[index - 1].atMost)
  if (!inOrder) reader.note(where, 'each "atMost" needs to be bigger than the one before it.')
  return counts
}

/** The "Leave it" choice's label and line. */
const readLeaveIt = (reader: JsonReader, file: Fields): ExpeditionKind['leaveIt'] => {
  const where = ['leaveIt']
  const leaveIt = reader.objectField(file, 'leaveIt', [])
  reader.onlyFields(leaveIt, ['label', 'text'], where)
  return { label: reader.text(leaveIt, 'label', where), text: reader.text(leaveIt, 'text', where) }
}
