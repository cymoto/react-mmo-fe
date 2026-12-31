/**
 * Aid quests (n): "[a kingdom] needs aid", read from data/aidQuests.json.
 *
 * The file says how often a new aid quest comes, how much food and medicine it can need,
 * what it pays, how tough the enemies get as the cargo grows, and each route's stops in
 * order. The rules that use it are in ../aid/ (see aid/aidQuest.ts for the list).
 */
import type { AidRoute, AidStopKind } from '../../config/aidQuests'
import { blanksIn } from '../story/fillBlanks'
import { JsonReader, type Fields, type Where } from './jsonReader'

/** The file's name, as its mistakes name it. */
const FILE = 'aidQuests.json'

/**
 * The routes the game knows, in the order the board rolls them. Each needs its own rules
 * (a naval route needs your transports), so a new route takes code as well as data.
 */
export const AID_ROUTE_NAMES: readonly AidRoute[] = ['ground', 'naval', 'both']

/** The kinds of stop an aid quest can have: a story event, a convoy battle on the road, or a pirate fight at sea. */
export const AID_STOP_KINDS: readonly AidStopKind[] = ['event', 'convoy', 'sea']

/** A number that starts at `base` and grows by `perStep` for each step of cargo. */
export interface GrowingNumber {
  base: number
  perStep: number
}

/** One route: the words on its board card, and its stops in order. */
export interface AidRouteData {
  label: string
  stops: AidStopKind[]
}

/** Everything in aidQuests.json, checked. */
export interface AidQuestKind {
  /** Like "{kingdom} needs aid": {kingdom} is filled with the kingdom in need. */
  name: string
  /** Hours between new aid quests. */
  everyHours: number
  /** Food and medicine are each rolled from min to max, in whole roundTo; every `step` more of the two together is one step. */
  cargo: { min: number; max: number; roundTo: number; step: number }
  /** Copper for the smallest aid quest, copper more per step, and experience per stop for each party member. */
  reward: { copper: number; copperPerStep: number; experiencePerStop: number }
  challengeRating: GrowingNumber
  convoyStrength: GrowingNumber
  pirateRating: GrowingNumber
  routes: Record<AidRoute, AidRouteData>
}

/** Reads aidQuests.json (as loaded JSON): the settings with safe values, and every mistake in plain words. */
export const readAidQuests = (raw: unknown): { kind: AidQuestKind; problems: string[] } => {
  const reader = new JsonReader(FILE)
  const file = reader.object(raw, [], 'needs to be an object { ... }.')
  reader.onlyFields(file, ['name', 'everyHours', 'cargo', 'reward', 'challengeRating', 'convoyStrength', 'pirateRating', 'routes'], [])
  const kind: AidQuestKind = {
    name: readName(reader, file),
    everyHours: reader.number(file, 'everyHours', [], { atLeast: 0.01 }),
    cargo: readCargo(reader, file),
    reward: readReward(reader, file),
    challengeRating: readGrowing(reader, file, 'challengeRating', 1),
    convoyStrength: readGrowing(reader, file, 'convoyStrength', 0),
    pirateRating: readGrowing(reader, file, 'pirateRating', 0),
    routes: readRoutes(reader, file),
  }
  return { kind, problems: reader.problems }
}

/** The quest's name, with only the {kingdom} blank. */
const readName = (reader: JsonReader, file: Fields): string => {
  const name = reader.text(file, 'name', [])
  for (const blank of blanksIn(name)) {
    if (blank !== 'kingdom') reader.note([], `unknown blank {${blank}} in "name" (an aid quest’s name can only use {kingdom}).`)
  }
  return name
}

/** How much cargo, and a mistake if the least is more than the most. */
const readCargo = (reader: JsonReader, file: Fields): AidQuestKind['cargo'] => {
  const where = ['cargo']
  const cargo = reader.objectField(file, 'cargo', [])
  reader.onlyFields(cargo, ['min', 'max', 'roundTo', 'step'], where)
  const min = reader.number(cargo, 'min', where, { whole: true, atLeast: 0 })
  const max = reader.number(cargo, 'max', where, { whole: true, atLeast: 0 })
  if (max < min) reader.note(where, `"max" needs to be at least "min" (${min}).`)
  // roundTo and step are divided by, so 0 would break the rolls (see src/config/tests/stepsAboveZero.test.ts).
  const roundTo = reader.number(cargo, 'roundTo', where, { whole: true, atLeast: 1 })
  const step = reader.number(cargo, 'step', where, { whole: true, atLeast: 1 })
  return { min, max, roundTo, step }
}

/** What an aid quest pays. */
const readReward = (reader: JsonReader, file: Fields): AidQuestKind['reward'] => {
  const where = ['reward']
  const reward = reader.objectField(file, 'reward', [])
  reader.onlyFields(reward, ['copper', 'copperPerStep', 'experiencePerStop'], where)
  return {
    copper: reader.number(reward, 'copper', where, { whole: true, atLeast: 0 }),
    copperPerStep: reader.number(reward, 'copperPerStep', where, { whole: true, atLeast: 0 }),
    experiencePerStop: reader.number(reward, 'experiencePerStop', where, { whole: true, atLeast: 0 }),
  }
}

/** A { base, perStep } pair; `lowest` is the smallest the base may be. */
const readGrowing = (reader: JsonReader, file: Fields, key: string, lowest: number): GrowingNumber => {
  const where = [key]
  const growing = reader.objectField(file, key, [])
  reader.onlyFields(growing, ['base', 'perStep'], where)
  return { base: reader.number(growing, 'base', where, { atLeast: lowest }), perStep: reader.number(growing, 'perStep', where, { atLeast: 0 }) }
}

/** Every route the game knows, each with its label and stops; a mistake for a missing or unknown one. */
const readRoutes = (reader: JsonReader, file: Fields): Record<AidRoute, AidRouteData> => {
  const where = ['routes']
  const routes = reader.objectField(file, 'routes', [])
  for (const key of Object.keys(routes)) {
    if (!(AID_ROUTE_NAMES as readonly string[]).includes(key)) reader.note(where, `unknown route "${key}" (the routes are "ground", "naval" and "both").`)
  }
  const read = (route: AidRoute): AidRouteData => {
    if (routes[route] === undefined) {
      reader.note(where, `the route "${route}" is missing.`)
      return { label: route, stops: ['event'] }
    }
    return readRoute(reader, routes[route], [...where, route])
  }
  return { ground: read('ground'), naval: read('naval'), both: read('both') }
}

/** One route's label and stops: only known kinds of stop, and an event first (the board's Start sets one up). */
const readRoute = (reader: JsonReader, raw: unknown, where: Where): AidRouteData => {
  const route = reader.object(raw, where, 'needs to be an object like { "label": "Ground", "stops": ["event", "convoy"] }.')
  reader.onlyFields(route, ['label', 'stops'], where)
  const label = reader.text(route, 'label', where)
  const stops = reader.list(route, 'stops', where).filter((stop): stop is AidStopKind => {
    const known = (AID_STOP_KINDS as readonly unknown[]).includes(stop)
    if (!known) reader.note(where, `unknown stop ${JSON.stringify(stop)} (stops are "event", "convoy" and "sea").`)
    return known
  })
  if (stops.length > 0 && stops[0] !== 'event') reader.note(where, 'the first stop must be "event".')
  if (Array.isArray(route.stops) && route.stops.length === 0) reader.note(where, '"stops" needs at least one stop.')
  return { label, stops }
}
