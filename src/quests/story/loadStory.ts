/**
 * The loader: reads the two content files, checks every event, location and
 * shared choice (with the ContentChecker in contentChecker.ts), and lists
 * anything wrong (like Quest's loader does).
 *
 * Anything with a problem is left out, so one broken event can't break a quest.
 */
import { ContentChecker } from './contentChecker'
import { eventsFileProblems, piecesFileProblems } from './shapeCheck'
import { isFields, type Fields } from '../kinds/jsonReader'
import type { Location, SharedRule, StoryChoice, StoryEvent, StoryLibrary } from './types'

export interface LoadResult {
  library: StoryLibrary
  /** Plain sentences like 'events.json, event "shrine", tags[0]: unknown tag "dragn" (did you mean "dragon"?); allowed: ...'. Empty when all is well. */
  problems: string[]
}

/** Reads events.json and pieces.json (as loaded JSON) into a checked library. */
export const loadStory = (eventsFile: unknown, piecesFile: unknown): LoadResult => {
  const events = record(eventsFile)
  const pieces = record(piecesFile)
  const villains = strings(events.villains)
  const checker = new ContentChecker(readTagGroups(pieces.tags), Object.keys(record(pieces.families)))
  eventsFileProblems(events).forEach((problem) => checker.noteAbout('events.json', problem))
  piecesFileProblems(pieces).forEach((problem) => checker.noteAbout('pieces.json', problem))
  // The villains are read first, so each event's "bosses" list can be checked against them.
  const villainParts = readVillainParts(pieces, villains, checker)
  const locations = list(pieces.locations).filter((raw) => checker.checkLocation(readLocation(raw), record(raw))).map(readLocation)
  const rules = list(pieces.rules).map((r) => record(r) as unknown as SharedRule).filter((r) => checker.checkRule(r))
  // Each event is checked as written (its raw fields, for their types) and as read (with the defaults filled in).
  const storyEvents = list(events.events)
    .filter((raw, index) => checker.checkEvent(readEvent(raw), locations, record(raw), index))
    .map(readEvent)
  return {
    library: { events: storyEvents, locations, rules, ...villainParts, villains, places: strings(events.places) },
    problems: checker.problems,
  }
}

/** The villains' tags and minion families from pieces.json, checked, and told to the checker so it knows the bosses. */
const readVillainParts = (pieces: Record<string, unknown>, villains: string[], checker: ContentChecker): Pick<StoryLibrary, 'villainTags' | 'villainFamilies'> => {
  const villainTags = readVillainTags(pieces.villainTags, checker)
  const villainFamilies = readVillainFamilies(pieces.villainFamilies, checker)
  checker.knowBosses(villains, villainTags)
  return { villainTags, villainFamilies }
}

/** An event as written, with the defaults filled in (kind obstacle, weight 1, no tags, no picture, any boss). */
const readEvent = (raw: unknown): StoryEvent => {
  const e = record(raw)
  return {
    ...(e as unknown as StoryEvent),
    bosses: e.bosses === undefined ? undefined : strings(e.bosses),
    family: e.family === undefined ? undefined : String(e.family),
    id: typeof e.id === 'string' ? e.id : String(e.title ?? 'unnamed'),
    kind: (e.kind as StoryEvent['kind']) ?? 'obstacle',
    tags: strings(e.tags),
    needs: strings(e.needs),
    forbids: strings(e.forbids),
    weight: typeof e.weight === 'number' ? e.weight : 1,
    image: typeof e.image === 'string' ? e.image : '',
    setup: typeof e.setup === 'string' ? e.setup : '',
    aftermath: typeof e.aftermath === 'string' ? e.aftermath : '',
    choices: list(e.choices) as StoryChoice[],
  }
}

/** A location as written, with weight 1 if it gives none, and empty word lists for missing ones. */
const readLocation = (raw: unknown): Location => {
  const l = record(raw)
  const words = record(l.words)
  return {
    id: String(l.id),
    weight: typeof l.weight === 'number' ? l.weight : 1,
    tags: strings(l.tags),
    words: { spot: strings(words.spot), path: strings(words.path), cover: strings(words.cover) },
  }
}

/** pieces.json "tags" is { group: { tag: "what it means" } }. This keeps just the tag names per group. */
const readTagGroups = (raw: unknown): Record<string, string[]> => {
  const groups: Record<string, string[]> = {}
  for (const [group, tags] of Object.entries(record(raw))) groups[group] = Object.keys(record(tags))
  return groups
}

/** Each villain's tags, keeping only tags on the tag list (unknown ones are reported). */
const readVillainTags = (raw: unknown, checker: ContentChecker): Record<string, string[]> => {
  const result: Record<string, string[]> = {}
  for (const [villain, tags] of Object.entries(record(raw))) {
    const unknown = strings(tags).filter((tag) => !checker.isKnownTag(tag))
    unknown.forEach((tag) => checker.noteAbout(`pieces.json, villain "${villain}"`, checker.unknownTag(tag)))
    result[villain] = strings(tags).filter((tag) => checker.isKnownTag(tag))
  }
  return result
}

/** Each villain's minion families, keeping only families on the list (unknown ones are reported). */
const readVillainFamilies = (raw: unknown, checker: ContentChecker): Record<string, string[]> => {
  const result: Record<string, string[]> = {}
  for (const [villain, families] of Object.entries(record(raw))) {
    const unknown = strings(families).filter((family) => !checker.isKnownFamily(family))
    unknown.forEach((family) => checker.noteAbout(`pieces.json, villain "${villain}"`, checker.unknownFamily(family)))
    result[villain] = strings(families).filter((family) => checker.isKnownFamily(family))
  }
  return result
}

// Small helpers that turn loaded JSON (which could be anything) into the shape we expect.
// Each gives back an empty value (no fields, an empty list) instead of failing on a wrong shape.

/** The value as an object of fields, or {} when it isn't a plain object. */
const record = (value: unknown): Fields => {
  return isFields(value) ? value : {}
}
/** The value as a list, or [] when it isn't one. */
const list = (value: unknown): unknown[] => {
  return Array.isArray(value) ? value : []
}
/** Only the strings in the value's list. */
const strings = (value: unknown): string[] => {
  return list(value).filter((item): item is string => typeof item === 'string')
}
