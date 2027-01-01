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
 * Every problem names the file, the piece, the choice (inside one) and the place in it
 * (the field, and which step of a list counting from 0), then what's wrong, a guess at the
 * word meant and every word allowed there, like
 *   events.json, event "wolves", choice 2 ("Feed them"), chosen[1]: unknown effect {"hael":5} (did you mean "heal"?); allowed: say, if, ...
 */
import { LOCATION_BLANKS, MAX_CHOICES } from './composeEvent'
import { CONDITION_NAMES, innerConditions, isKnownCondition } from './conditions'
import { EFFECT_NAMES, effectName, effectProblems } from './effects'
import { blanksIn } from './fillBlanks'
import { ANY_BOSS } from './forVillain'
import { locationsFor } from './pickLocation'
import { STAT_CODES } from './statCodes'
import { isKnownTarget, TARGET_NAMES } from './targets'
import { choiceShapeProblems, eventShapeProblems, locationShapeProblems, ruleShapeProblems, stepShapeProblem } from './shapeCheck'
import { isFields, type Fields } from '../kinds/jsonReader'
import { allowedList, hintFor } from '../../contentCheck/wordHints'
import type { Condition, Location, SharedRule, Step, StoryChoice, StoryEvent } from './types'

/** The kinds an event may be. */
const EVENT_KINDS = ['obstacle', 'discovery']

/** Every blank the game knows how to fill. */
const KNOWN_BLANKS = [
  'place',
  'villain',
  'voters',
  'voter',
  ...LOCATION_BLANKS,
  ...Object.keys(STAT_CODES).map((code) => `best_${code}`),
]

/**
 * How a problem names an event: 'event "wolves"' by its id, or by its place in the
 * list (and its title) when it has no id, like 'event 3 ("A good event")'.
 */
const eventPlace = (raw: Fields, index: number): string => {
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
  private allTags: string[]
  /** The tags quests can pick up with addTag (the "run" group). */
  private runTags: string[]
  /** The minion families on the list in pieces.json "families", like "skeletons". */
  private families: string[]
  /** What an event's "bosses" list may name: "any", a villain's name, or one of a villain's tags. */
  private bosses: string[] = [ANY_BOSS]
  /**
   * Problems found for the piece being checked right now, each with the choice and place it's in
   * (if any) in front: ', choice 1 ("Go"), chosen[0]: unknown effect ...' or ': fits no location'.
   */
  private current: string[] = []
  /** The choice being checked right now, like 'choice 1 ("Go")', or undefined outside a choice. */
  private inChoice: string | undefined
  /** Where in the piece (or its choice) the check is right now, outside in, like ['chosen[0]', 'then[1]']. */
  private at: string[] = []

  constructor(tagGroups: Record<string, string[]>, families: readonly string[]) {
    this.allTags = Object.values(tagGroups).flat()
    this.runTags = tagGroups.run ?? []
    this.families = [...families]
  }

  /** Learns the villains' names and tags, so events' "bosses" lists can be checked. */
  knowBosses(villains: readonly string[], villainTags: Record<string, string[]>): void {
    const newNames = [...villains, ...Object.values(villainTags).flat()].filter((name) => !this.bosses.includes(name))
    this.bosses.push(...new Set(newNames))
  }

  /** For families outside an event, like a villain's. */
  isKnownFamily(family: string): boolean {
    return this.families.includes(family)
  }

  /** 'unknown family "goblns" (did you mean "goblins"?); allowed: ...', for a family outside an event too. */
  unknownFamily(family: string): string {
    return `unknown family "${family}"${hintFor(family, this.families)}`
  }

  /** 'unknown tag "dragn" (did you mean "dragon"?); allowed: ...', for a tag outside an event too. */
  unknownTag(tag: string): string {
    return `unknown tag "${tag}"${hintFor(tag, this.allTags)}`
  }

  /**
   * An event: its shape (as written, `raw`), kind, tags, blanks, "requires", 1 to MAX_CHOICES
   * choices, and at least one location it fits. `index` is its place in the list, for an event with no id.
   */
  checkEvent(event: StoryEvent, locations: readonly Location[], raw: Fields = {}, index = 0): boolean {
    this.current = []
    eventShapeProblems(raw).forEach((problem) => this.note(problem))
    if (!EVENT_KINDS.includes(event.kind)) this.within('kind', () => this.note(`unknown kind "${event.kind}"${hintFor(event.kind, EVENT_KINDS)}`))
    this.checkTagLists(event as unknown as Fields, ['tags', 'needs', 'forbids'])
    this.within('title', () => this.checkBlanks(event.title))
    this.within('text', () => this.checkBlanks(event.text))
    if (event.requires !== undefined) this.within('requires', () => this.checkCondition(event.requires!))
    this.checkBosses(event)
    // A "choices" that isn't a list is already reported by the shape check.
    const choicesAreAList = raw.choices === undefined || Array.isArray(raw.choices)
    if (choicesAreAList && (event.choices.length < 1 || event.choices.length > MAX_CHOICES)) this.note(`needs 1 to ${MAX_CHOICES} choices`)
    event.choices.forEach((choice, choiceIndex) => this.checkChoiceAt(choice, choiceIndex))
    if (locationsFor(event, locations).length === 0) this.note('fits no location')
    return this.finish(`events.json, ${eventPlace(raw, index)}`)
  }

  /** A shared choice: its shape, its needs and forbids tags, and everything a choice is checked for. */
  checkRule(rule: SharedRule): boolean {
    this.current = []
    ruleShapeProblems(rule as unknown as Fields).forEach((problem) => this.note(problem))
    this.checkTagLists(rule as unknown as Fields, ['needs', 'forbids'])
    this.checkChoiceContent(rule)
    return this.finish(`pieces.json, shared choice "${rule.id}"`)
  }

  /** A location: its shape (as written, `raw`), its tags, and words for each of its blanks ({spot}, {path}, {cover}). */
  checkLocation(location: Location, raw: Fields = {}): boolean {
    this.current = []
    locationShapeProblems(raw).forEach((problem) => this.note(problem))
    this.checkTagLists(location as unknown as Fields, ['tags'])
    for (const blank of LOCATION_BLANKS) {
      if (!location.words[blank]?.length) this.within(`words.${blank}`, () => this.note(`no words for {${blank}}`))
    }
    return this.finish(`pieces.json, location "${location.id}"`)
  }

  /** Writes down a problem that isn't about one piece, like a field at the top of a file: `where` is "events.json" or 'pieces.json, villain "Naeruhn"'. */
  noteAbout(where: string, problem: string): void {
    this.problems.push(`${where}: ${problem}`)
  }

  /** For tags outside an event, like a villain's. */
  isKnownTag(tag: string): boolean {
    return this.allTags.includes(tag)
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
    this.within('label', () => this.checkBlanks(choice.label))
    this.checkTagLists(choice as unknown as Fields, ['tags'])
    if (choice.requires !== undefined) this.within('requires', () => this.checkCondition(choice.requires!))
    this.checkSteps('chosen', choice.chosen)
    this.checkSteps('outvoted', choice.outvoted)
  }

  /** Every step in the list under `field` ("chosen", "then"...), each at its place, like chosen[2]. */
  private checkSteps(field: string, steps: unknown): void {
    asSteps(steps).forEach((step, index) => this.within(`${field}[${index}]`, () => this.checkStep(step)))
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
      this.note(`unknown effect ${JSON.stringify(step)}${hintFor(Object.keys(step)[0] ?? '', EFFECT_NAMES)}`)
      return
    }
    if (typeof step.to === 'string' && !isKnownTarget(step.to)) this.note(unknownTarget(step.to))
    // Each effect type checks its own fields and values (see consequences/effectType.ts).
    effectProblems(step).forEach((problem) => this.note(problem))
    this.checkWhatTheEffectHolds(name, step)
  }

  /** Some effects hold more content to check: a say's text, an addTag's tag, an if's condition and its two step lists. */
  private checkWhatTheEffectHolds(name: string, step: Record<string, unknown>): void {
    if (name === 'say') this.checkBlanks(String(step.say))
    if (name === 'addTag') this.checkRunTag(String(step.addTag))
    if (name === 'if') {
      this.within('if', () => this.checkCondition(step.if as Condition))
      this.checkSteps('then', step.then)
      this.checkSteps('else', step.else)
    }
  }

  /** A condition: a kind the game knows, a known "who", a run tag for hasTag, and the same for every condition inside it. */
  private checkCondition(condition: Condition): void {
    if (!isKnownCondition(condition)) {
      const firstKey = typeof condition === 'object' && condition !== null ? (Object.keys(condition)[0] ?? '') : String(condition)
      this.note(`unknown condition ${JSON.stringify(condition)}${hintFor(firstKey, CONDITION_NAMES)}`)
      return
    }
    if (typeof condition === 'object') {
      if (typeof condition.who === 'string' && !isKnownTarget(condition.who)) this.note(unknownTarget(condition.who))
      if ('hasTag' in condition) this.checkRunTag(String(condition.hasTag))
    }
    const listName = typeof condition === 'object' ? ['all', 'any', 'not'].find((key) => key in condition) : undefined
    innerConditions(condition).forEach((inner, index) => this.within(listName === 'not' ? 'not' : `${listName}[${index}]`, () => this.checkCondition(inner)))
  }

  /** Every boss in the event's "bosses" list is known, and so is its family (see forVillain.ts). */
  private checkBosses(event: StoryEvent): void {
    ;(event.bosses ?? []).forEach((boss, index) => {
      if (!this.bosses.includes(boss)) this.within(`bosses[${index}]`, () => this.note(`unknown boss "${boss}"${hintFor(boss, this.bosses)}`))
    })
    if (event.family !== undefined && !this.isKnownFamily(event.family)) this.within('family', () => this.note(this.unknownFamily(event.family!)))
  }

  /** Every tag in each of these list fields (like "tags" and "needs") is on the tag list in pieces.json, each named at its place, like needs[1]. */
  private checkTagLists(piece: Fields, fields: readonly string[]): void {
    for (const field of fields) {
      asWords(piece[field]).forEach((tag, index) => {
        if (!this.isKnownTag(tag)) this.within(`${field}[${index}]`, () => this.note(this.unknownTag(tag)))
      })
    }
  }

  /** The tag is one a quest can pick up (the "run" group), as addTag and hasTag need. */
  private checkRunTag(tag: string): void {
    if (!this.runTags.includes(tag)) this.note(`"${tag}" is not a run tag${allowedList(this.runTags)}`)
  }

  /** Every {blank} in the text is one the game can fill (see KNOWN_BLANKS). Text of the wrong type is the shape check's to report. */
  private checkBlanks(text: unknown): void {
    if (typeof text !== 'string') return
    for (const blank of blanksIn(text)) {
      if (!KNOWN_BLANKS.includes(blank)) this.note(`unknown blank {${blank}}${hintFor(blank, KNOWN_BLANKS)}`)
    }
  }

  /** Runs a check one place deeper in the piece (like "chosen[2]"), so the problems it notes name that place. */
  private within(place: string, check: () => void): void {
    this.at.push(place)
    try {
      check()
    } finally {
      this.at.pop()
    }
  }

  /** Writes down a problem with the piece being checked, after the choice and the place in it (when inside one). */
  private note(problem: string): void {
    const choice = this.inChoice ? `, ${this.inChoice}` : ''
    const place = this.at.length > 0 ? `, ${this.at.join('.')}` : ''
    const placed = `${choice}${place}: ${problem}`
    // The same problem can come up twice in one place; list it once.
    if (!this.current.includes(placed)) this.current.push(placed)
  }

  /** Moves this piece's problems onto the main list, after `what` (like 'events.json, event "wolves"'). True when there were none. */
  private finish(what: string): boolean {
    this.problems.push(...this.current.map((placed) => `${what}${placed}`))
    return this.current.length === 0
  }
}

/** 'unknown target "pirat" (did you mean "pirate"?); allowed: party, voters, ...'. */
const unknownTarget = (target: string): string => {
  return `unknown target "${target}"${hintFor(target, TARGET_NAMES)}`
}
