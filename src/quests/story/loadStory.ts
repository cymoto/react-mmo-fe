/**
 * The loader: reads the two content files, checks every event, location and
 * shared choice, and lists anything wrong (like Quest's loader does).
 *
 * Anything with a problem is left out, so one broken event can't break a quest.
 * Every tag used anywhere must be on the tag list in pieces.json, and every
 * effect, condition, target and blank must be one the game knows. Each effect
 * also may only have the fields its type reads, with values it knows.
 */
import { innerConditions, isKnownCondition } from './conditions'
import { effectName, effectProblems } from './effects'
import { ANY_BOSS } from './forVillain'
import { blanksIn } from './fillBlanks'
import { LOCATION_BLANKS, MAX_CHOICES } from './composeEvent'
import { locationsFor } from './pickLocation'
import { STAT_CODES } from './statCodes'
import { isKnownTarget } from './targets'
import type { Condition, Location, SharedRule, Step, StoryChoice, StoryEvent, StoryLibrary } from './types'

export interface LoadResult {
  library: StoryLibrary
  /** Plain sentences like 'Event "shrine": unknown tag "dragon"'. Empty when all is well. */
  problems: string[]
}

/** Every blank the game knows how to fill. */
const KNOWN_BLANKS = new Set([
  'place',
  'villain',
  'voters',
  'voter',
  ...LOCATION_BLANKS,
  ...Object.keys(STAT_CODES).map((code) => `best_${code}`),
])

/** Reads events.json and pieces.json (as loaded JSON) into a checked library. */
export function loadStory(eventsFile: unknown, piecesFile: unknown): LoadResult {
  const events = record(eventsFile)
  const pieces = record(piecesFile)
  const tagGroups = readTagGroups(pieces.tags)
  const villains = strings(events.villains)
  const checker = new ContentChecker(tagGroups, Object.keys(record(pieces.families)))
  // The villains are read first, so each event's "bosses" list can be checked against them.
  const villainTags = readVillainTags(pieces.villainTags, checker)
  const villainFamilies = readVillainFamilies(pieces.villainFamilies, checker)
  checker.knowBosses(villains, villainTags)

  const locations = list(pieces.locations).map(readLocation).filter((l) => checker.checkLocation(l))
  const rules = list(pieces.rules).map((r) => r as SharedRule).filter((r) => checker.checkRule(r))
  const storyEvents = list(events.events)
    .map(readEvent)
    .filter((e) => checker.checkEvent(e, locations))

  return {
    library: {
      events: storyEvents,
      locations,
      rules,
      villainTags,
      villainFamilies,
      villains,
      places: strings(events.places),
      questNames: strings(events.quests),
    },
    problems: checker.problems,
  }
}

/**
 * Checks one piece of content at a time and writes down what's wrong.
 * Each check gives true when the piece is fine to use.
 */
class ContentChecker {
  problems: string[] = []
  /** Every tag on the list, from every group. */
  private allTags: Set<string>
  /** The tags quests can pick up with addTag (the "run" group). */
  private runTags: Set<string>
  /** The minion families on the list in pieces.json "families", like "skeletons". */
  private families: Set<string>
  /** What an event's "bosses" list may name: "any", a villain's name, or one of a villain's tags. */
  private bosses = new Set<string>([ANY_BOSS])
  /** Problems found for the piece being checked right now. */
  private current: string[] = []

  constructor(tagGroups: Record<string, string[]>, families: readonly string[]) {
    this.allTags = new Set(Object.values(tagGroups).flat())
    this.runTags = new Set(tagGroups.run ?? [])
    this.families = new Set(families)
  }

  /** Learns the villains' names and tags, so events' "bosses" lists can be checked. */
  knowBosses(villains: readonly string[], villainTags: Record<string, string[]>): void {
    for (const name of villains) this.bosses.add(name)
    for (const tag of Object.values(villainTags).flat()) this.bosses.add(tag)
  }

  /** For families outside an event, like a villain's. */
  isKnownFamily(family: string): boolean {
    return this.families.has(family)
  }

  /** An event: its kind, tags, blanks, "requires", 1 to MAX_CHOICES choices, and at least one location it fits. */
  checkEvent(event: StoryEvent, locations: readonly Location[]): boolean {
    this.current = []
    if (!['obstacle', 'discovery'].includes(event.kind)) this.note(`unknown kind "${event.kind}"`)
    this.checkTags([...event.tags, ...event.needs, ...event.forbids])
    this.checkBlanks(event.title)
    this.checkBlanks(event.text)
    if (event.requires !== undefined) this.checkCondition(event.requires)
    this.checkBosses(event)
    if (event.choices.length < 1 || event.choices.length > MAX_CHOICES) this.note('needs 1 to 4 choices')
    event.choices.forEach((choice) => this.checkChoice(choice))
    if (locationsFor(event, locations).length === 0) this.note('fits no location')
    return this.finish(`Event "${event.id}"`)
  }

  /** A shared choice: its needs and forbids tags, and everything a choice is checked for. */
  checkRule(rule: SharedRule): boolean {
    this.current = []
    this.checkTags([...(rule.needs ?? []), ...(rule.forbids ?? [])])
    this.checkChoice(rule)
    return this.finish(`Rule "${rule.id}"`)
  }

  /** A location: its tags, and words for each of its blanks ({spot}, {path}, {cover}). */
  checkLocation(location: Location): boolean {
    this.current = []
    this.checkTags(location.tags)
    for (const blank of LOCATION_BLANKS) {
      if (!location.words[blank]?.length) this.note(`no words for {${blank}}`)
    }
    return this.finish(`Location "${location.id}"`)
  }

  /** For tags outside an event, like a villain's. */
  isKnownTag(tag: string): boolean {
    return this.allTags.has(tag)
  }

  /** A choice: its label and its blanks, its tags, its "requires", and every step of both its outcomes. */
  private checkChoice(choice: StoryChoice): void {
    if (typeof choice.label !== 'string') this.note('a choice has no label')
    else this.checkBlanks(choice.label)
    this.checkTags(choice.tags ?? [])
    if (choice.requires !== undefined) this.checkCondition(choice.requires)
    this.checkSteps(choice.chosen ?? [])
    this.checkSteps(choice.outvoted ?? [])
  }

  private checkSteps(steps: readonly Step[]): void {
    for (const step of steps) this.checkStep(step)
  }

  /** A step is narration (check its blanks) or an effect (check the effect). */
  private checkStep(step: Step): void {
    if (typeof step === 'string') this.checkBlanks(step)
    else this.checkEffect(step)
  }

  private checkEffect(step: Record<string, unknown>): void {
    const name = effectName(step)
    if (!name) {
      this.note(`unknown effect ${JSON.stringify(step)}`)
      return
    }
    if (typeof step.to === 'string' && !isKnownTarget(step.to)) this.note(`unknown target "${step.to}"`)
    // Each effect type checks its own fields and values (see consequences/effectType.ts).
    effectProblems(step).forEach((problem) => this.note(problem))
    this.checkWhatTheEffectHolds(name, step)
  }

  /** Some effects hold more content to check: a say's text, an addTag's tag, an if's condition and its two step lists. */
  private checkWhatTheEffectHolds(name: string, step: Record<string, unknown>): void {
    if (name === 'say') this.checkBlanks(String(step.say))
    if (name === 'addTag') this.checkRunTag(String(step.addTag))
    if (name === 'if') {
      this.checkCondition(step.if as Condition)
      this.checkSteps(asSteps(step.then))
      this.checkSteps(asSteps(step.else))
    }
  }

  /** A condition: a kind the game knows, a known "who", a run tag for hasTag, and the same for every condition inside it. */
  private checkCondition(condition: Condition): void {
    if (!isKnownCondition(condition)) {
      this.note(`unknown condition ${JSON.stringify(condition)}`)
      return
    }
    if (typeof condition === 'object') {
      if (typeof condition.who === 'string' && !isKnownTarget(condition.who)) this.note(`unknown target "${condition.who}"`)
      if ('hasTag' in condition) this.checkRunTag(String(condition.hasTag))
    }
    innerConditions(condition).forEach((inner) => this.checkCondition(inner))
  }

  /** Every boss in the event's "bosses" list is known, and so is its family (see forVillain.ts). */
  private checkBosses(event: StoryEvent): void {
    for (const boss of event.bosses ?? []) {
      if (!this.bosses.has(boss)) this.note(`unknown boss "${boss}"`)
    }
    if (event.family !== undefined && !this.families.has(event.family)) this.note(`unknown family "${event.family}"`)
  }

  /** Every tag is on the tag list in pieces.json. */
  private checkTags(tags: readonly string[]): void {
    for (const tag of tags) {
      if (!this.allTags.has(tag)) this.note(`unknown tag "${tag}"`)
    }
  }

  /** The tag is one a quest can pick up (the "run" group), as addTag and hasTag need. */
  private checkRunTag(tag: string): void {
    if (!this.runTags.has(tag)) this.note(`"${tag}" is not a run tag`)
  }

  /** Every {blank} in the text is one the game can fill (see KNOWN_BLANKS). */
  private checkBlanks(text: string): void {
    for (const blank of blanksIn(text)) {
      if (!KNOWN_BLANKS.has(blank)) this.note(`unknown blank {${blank}}`)
    }
  }

  private note(problem: string): void {
    // The same problem can come up twice in one event; list it once.
    if (!this.current.includes(problem)) this.current.push(problem)
  }

  /** Moves this piece's problems onto the main list. True when there were none. */
  private finish(what: string): boolean {
    this.problems.push(...this.current.map((problem) => `${what}: ${problem}`))
    return this.current.length === 0
  }
}

/** An event as written, with the defaults filled in (kind obstacle, weight 1, no tags, no picture, any boss). */
function readEvent(raw: unknown): StoryEvent {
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
function readLocation(raw: unknown): Location {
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
function readTagGroups(raw: unknown): Record<string, string[]> {
  const groups: Record<string, string[]> = {}
  for (const [group, tags] of Object.entries(record(raw))) groups[group] = Object.keys(record(tags))
  return groups
}

/** Each villain's tags, keeping only tags on the tag list (unknown ones are reported). */
function readVillainTags(raw: unknown, checker: ContentChecker): Record<string, string[]> {
  const result: Record<string, string[]> = {}
  for (const [villain, tags] of Object.entries(record(raw))) {
    const unknown = strings(tags).filter((tag) => !checker.isKnownTag(tag))
    unknown.forEach((tag) => checker.problems.push(`Villain "${villain}": unknown tag "${tag}"`))
    result[villain] = strings(tags).filter((tag) => checker.isKnownTag(tag))
  }
  return result
}

/** Each villain's minion families, keeping only families on the list (unknown ones are reported). */
function readVillainFamilies(raw: unknown, checker: ContentChecker): Record<string, string[]> {
  const result: Record<string, string[]> = {}
  for (const [villain, families] of Object.entries(record(raw))) {
    const unknown = strings(families).filter((family) => !checker.isKnownFamily(family))
    unknown.forEach((family) => checker.problems.push(`Villain "${villain}": unknown family "${family}"`))
    result[villain] = strings(families).filter((family) => checker.isKnownFamily(family))
  }
  return result
}

// Small helpers that turn loaded JSON (which could be anything) into the shape we expect.
// Each gives back an empty value (no fields, an empty list) instead of failing on a wrong shape.

/** The value as an object of fields, or {} when it isn't a plain object. */
function record(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {}
}
/** The value as a list, or [] when it isn't one. */
function list(value: unknown): unknown[] {
  return Array.isArray(value) ? value : []
}
/** Only the strings in the value's list. */
function strings(value: unknown): string[] {
  return list(value).filter((item): item is string => typeof item === 'string')
}
/** The value as a list of steps (the loader checks each one). */
function asSteps(value: unknown): Step[] {
  return list(value) as Step[]
}
