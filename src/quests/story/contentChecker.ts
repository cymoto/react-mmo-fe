/**
 * The content checker the loader (loadStory.ts) runs over every event,
 * location and shared choice. It writes down anything wrong, so the loader
 * can leave that piece out and list the problem.
 *
 * Every tag used anywhere must be on the tag list in pieces.json, and every
 * effect, condition, target and blank must be one the game knows. Each effect
 * also may only have the fields its type reads, with values it knows. Each
 * event, choice and location must have the right shape too: fields of the right
 * type, no empty text where something must be said, and no field the game
 * doesn't read (often a typo; see shapeCheck.ts).
 *
 * Every problem names the file, the piece and (inside a choice) the choice, like
 *   events.json, event "wolves", choice 2 ("Feed them"): unknown effect {"feed":1}
 */
import { LOCATION_BLANKS, MAX_CHOICES } from './composeEvent'
import { innerConditions, isKnownCondition } from './conditions'
import { effectName, effectProblems } from './effects'
import { blanksIn } from './fillBlanks'
import { ANY_BOSS } from './forVillain'
import { locationsFor } from './pickLocation'
import { STAT_CODES } from './statCodes'
import { isKnownTarget } from './targets'
import { choiceShapeProblems, eventShapeProblems, locationShapeProblems, ruleShapeProblems, stepShapeProblem } from './shapeCheck'
import { isFields, type Fields } from '../kinds/jsonReader'
import type { Condition, Location, SharedRule, Step, StoryChoice, StoryEvent } from './types'

/** Every blank the game knows how to fill. */
const KNOWN_BLANKS = new Set([
  'place',
  'villain',
  'voters',
  'voter',
  ...LOCATION_BLANKS,
  ...Object.keys(STAT_CODES).map((code) => `best_${code}`),
])

/**
 * How a problem names an event: 'event "wolves"' by its id, or by its place in the
 * list (and its title) when it has no id, like 'event 3 ("A good event")'.
 */
export const eventPlace = (raw: Fields, index: number): string => {
  if (typeof raw.id === 'string' && raw.id.trim() !== '') return `event "${raw.id}"`
  return typeof raw.title === 'string' && raw.title.trim() !== '' ? `event ${index + 1} ("${raw.title}")` : `event ${index + 1}`
}

/** How a problem names a choice: 'choice 2 ("Feed them")', or 'choice 2' when its label is missing or empty. */
export const choicePlace = (choice: StoryChoice, index: number): string => {
  return typeof choice.label === 'string' && choice.label.trim() !== '' ? `choice ${index + 1} ("${choice.label}")` : `choice ${index + 1}`
}

/** The value as a list of steps, or [] when it isn't a list (the checker checks each step). */
const asSteps = (value: unknown): Step[] => {
  return Array.isArray(value) ? (value as Step[]) : []
}

/** The value as a list of words, or [] when it isn't a list (the shape check reports that). */
const asWords = (value: unknown): string[] => {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []
}

/**
 * Checks one piece of content at a time and writes down what's wrong.
 * Each check gives true when the piece is fine to use.
 */
export class ContentChecker {
  problems: string[] = []
  /** Every tag on the list, from every group. */
  private allTags: Set<string>
  /** The tags quests can pick up with addTag (the "run" group). */
  private runTags: Set<string>
  /** The minion families on the list in pieces.json "families", like "skeletons". */
  private families: Set<string>
  /** What an event's "bosses" list may name: "any", a villain's name, or one of a villain's tags. */
  private bosses = new Set<string>([ANY_BOSS])
  /**
   * Problems found for the piece being checked right now, each with the choice it's in
   * (if any) in front: ', choice 1 ("Go"): unknown effect ...' or ': fits no location'.
   */
  private current: string[] = []
  /** The choice being checked right now, like 'choice 1 ("Go")', or undefined outside a choice. */
  private inChoice: string | undefined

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

  /**
   * An event: its shape (as written, `raw`), kind, tags, blanks, "requires", 1 to MAX_CHOICES
   * choices, and at least one location it fits. `index` is its place in the list, for an event with no id.
   */
  checkEvent(event: StoryEvent, locations: readonly Location[], raw: Fields = {}, index = 0): boolean {
    this.current = []
    eventShapeProblems(raw).forEach((problem) => this.note(problem))
    if (!['obstacle', 'discovery'].includes(event.kind)) this.note(`unknown kind "${event.kind}"`)
    this.checkTags([...event.tags, ...event.needs, ...event.forbids])
    this.checkBlanks(event.title)
    this.checkBlanks(event.text)
    if (event.requires !== undefined) this.checkCondition(event.requires)
    this.checkBosses(event)
    // A "choices" that isn't a list is already reported by the shape check.
    const choicesAreAList = raw.choices === undefined || Array.isArray(raw.choices)
    if (choicesAreAList && (event.choices.length < 1 || event.choices.length > MAX_CHOICES)) this.note('needs 1 to 4 choices')
    event.choices.forEach((choice, choiceIndex) => this.checkChoiceAt(choice, choiceIndex))
    if (locationsFor(event, locations).length === 0) this.note('fits no location')
    return this.finish(`events.json, ${eventPlace(raw, index)}`)
  }

  /** A shared choice: its shape, its needs and forbids tags, and everything a choice is checked for. */
  checkRule(rule: SharedRule): boolean {
    this.current = []
    ruleShapeProblems(rule as unknown as Fields).forEach((problem) => this.note(problem))
    this.checkTags([...(rule.needs ?? []), ...(rule.forbids ?? [])])
    this.checkChoiceContent(rule)
    return this.finish(`pieces.json, shared choice "${rule.id}"`)
  }

  /** A location: its shape (as written, `raw`), its tags, and words for each of its blanks ({spot}, {path}, {cover}). */
  checkLocation(location: Location, raw: Fields = {}): boolean {
    this.current = []
    locationShapeProblems(raw).forEach((problem) => this.note(problem))
    this.checkTags(location.tags)
    for (const blank of LOCATION_BLANKS) {
      if (!location.words[blank]?.length) this.note(`no words for {${blank}}`)
    }
    return this.finish(`pieces.json, location "${location.id}"`)
  }

  /** Writes down a problem that isn't about one piece, like a field at the top of a file: `where` is "events.json" or 'pieces.json, villain "Naeruhn"'. */
  noteAbout(where: string, problem: string): void {
    this.problems.push(`${where}: ${problem}`)
  }

  /** For tags outside an event, like a villain's. */
  isKnownTag(tag: string): boolean {
    return this.allTags.has(tag)
  }

  /** The event's choice number `index`: its shape and its content, with every problem naming the choice. */
  private checkChoiceAt(choice: StoryChoice, index: number): void {
    // A choice that isn't an object is already reported by the event's shape check.
    if (!isFields(choice)) return
    this.inChoice = choicePlace(choice, index)
    choiceShapeProblems(choice as unknown as Fields).forEach((problem) => this.note(problem))
    this.checkChoiceContent(choice)
    this.inChoice = undefined
  }

  /** A choice's label's blanks, its tags, its "requires", and every step of both its outcomes. */
  private checkChoiceContent(choice: StoryChoice): void {
    this.checkBlanks(choice.label)
    this.checkTags(asWords(choice.tags))
    if (choice.requires !== undefined) this.checkCondition(choice.requires)
    this.checkSteps(asSteps(choice.chosen))
    this.checkSteps(asSteps(choice.outvoted))
  }

  /** Every step in a list of steps. */
  private checkSteps(steps: readonly Step[]): void {
    for (const step of steps) this.checkStep(step)
  }

  /** A step is narration (check its blanks) or an effect (check the effect); anything else is reported. */
  private checkStep(step: Step): void {
    const shapeProblem = stepShapeProblem(step)
    if (shapeProblem) this.note(shapeProblem)
    if (typeof step === 'string') this.checkBlanks(step)
    else if (isFields(step)) this.checkEffect(step)
  }

  /** An effect: a kind the game knows, a known target, the fields its type allows, and what it holds. */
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

  /** Every {blank} in the text is one the game can fill (see KNOWN_BLANKS). Text of the wrong type is the shape check's to report. */
  private checkBlanks(text: unknown): void {
    if (typeof text !== 'string') return
    for (const blank of blanksIn(text)) {
      if (!KNOWN_BLANKS.has(blank)) this.note(`unknown blank {${blank}}`)
    }
  }

  /** Writes down a problem with the piece being checked (and the choice, when inside one). */
  private note(problem: string): void {
    const placed = this.inChoice ? `, ${this.inChoice}: ${problem}` : `: ${problem}`
    // The same problem can come up twice in one event; list it once.
    if (!this.current.includes(placed)) this.current.push(placed)
  }

  /** Moves this piece's problems onto the main list, after `what` (like 'events.json, event "wolves"'). True when there were none. */
  private finish(what: string): boolean {
    this.problems.push(...this.current.map((placed) => `${what}${placed}`))
    return this.current.length === 0
  }
}
