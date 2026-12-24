/**
 * Encyclopedia entries for every quest event: the little scenes a quest stops
 * at, read from src/quests/story/data/events.json through the story loader
 * (STORY), so only events that passed the loader's checks are listed.
 *
 * There are a lot of them, so they come in groups: the events any villain's
 * quest can meet, then one group per minion family (skeletons, automatons...),
 * whose events only come up when the quest's villain brings that family.
 * The last group is the shared choices any event can get when the scene fits.
 */
import { STAT_INFO } from '../heroes/stats'
import { conditionName } from '../quests/story/conditions'
import { LOCATION_BLANKS } from '../quests/story/composeEvent'
import { fillBlanks, type Words } from '../quests/story/fillBlanks'
import { isForVillain, villainOf } from '../quests/story/forVillain'
import { STORY } from '../quests/story/library'
import { bestNameFor, STAT_CODES, statForCode } from '../quests/story/statCodes'
import type { Condition, SharedRule, Step, StoryChoice, StoryEvent } from '../quests/story/types'
import { capitalize, type InfoEntry, type InfoGroup } from './infoEntry'

/** Every event in its group, then the shared choices. */
export function eventGroups(): InfoGroup[] {
  return [...eventGroupsByFamily(), sharedChoicesGroup()]
}

/** One quest event: its kind, text, who it's for, where it happens, and its choices. */
export function eventEntry(event: StoryEvent): InfoEntry {
  return {
    id: `event-${event.id}`,
    name: shownText(event.title),
    picture: event.image || undefined,
    facts: [
      KIND_FACTS[event.kind],
      shownText(event.text),
      villainsFact(event),
      ...placeFacts(event.needs, event.forbids),
      ...(event.requires === undefined ? [] : [`Only after ${conditionText(event.requires)}`]),
      ...event.choices.map(choiceFact),
    ],
  }
}

/** A shared choice (like "Leave it be"): the scenes it shows up in, and what it needs. */
export function sharedChoiceEntry(rule: SharedRule): InfoEntry {
  return {
    id: `choice-${rule.id}`,
    name: shownText(rule.label),
    facts: [
      ...sceneFacts(rule.needs ?? [], rule.forbids ?? []),
      ...(rule.requires === undefined ? [] : [`Needs ${conditionText(rule.requires)}`]),
    ],
  }
}

// ---------------------------------------------------------------------------
// Groups
// ---------------------------------------------------------------------------

/** The key for events with no family that any villain can meet. */
const ANY_VILLAIN_GROUP = 'any'
/** The key for events with no family that only some villains meet (their "bosses" list says who). */
const SOME_VILLAINS_GROUP = 'some'

/** The event groups: any villain first, then each family in the order events.json first uses it. */
function eventGroupsByFamily(): InfoGroup[] {
  const keys = [ANY_VILLAIN_GROUP, SOME_VILLAINS_GROUP, ...new Set(STORY.events.flatMap((e) => (e.family ? [e.family] : [])))]
  return keys
    .map((key) => ({ ...groupHeading(key), id: `events-${key}`, entries: STORY.events.filter((e) => groupKeyOf(e) === key).map(eventEntry) }))
    .filter((group) => group.entries.length > 0)
}

/** Which group an event goes in: its family, or any / some villains when it has none. */
function groupKeyOf(event: StoryEvent): string {
  if (event.family) return event.family
  return villainsFor(event).length === STORY.villains.length ? ANY_VILLAIN_GROUP : SOME_VILLAINS_GROUP
}

/** A group's title and the line under it. */
function groupHeading(key: string): { title: string; intro?: string } {
  if (key === ANY_VILLAIN_GROUP) return { title: 'Any villain', intro: 'These can come up on any quest.' }
  if (key === SOME_VILLAINS_GROUP) return { title: 'Some villains', intro: 'Only on the quests of the villains each one names.' }
  return { title: capitalize(key), intro: `Only on quests whose villain brings ${key}: ${villainsUsingFamily(key).join(', ')}` }
}

/** The villains whose quests use this minion family. */
function villainsUsingFamily(family: string): string[] {
  return STORY.villains.filter((villain) => villainOf(villain, STORY).families.includes(family))
}

/** The shared choices, as the last group. */
function sharedChoicesGroup(): InfoGroup {
  return {
    id: 'events-shared',
    title: 'Choices any event can get',
    intro: 'Added to any event whose scene fits, on top of its own choices.',
    entries: STORY.rules.map(sharedChoiceEntry),
  }
}

// ---------------------------------------------------------------------------
// Facts
// ---------------------------------------------------------------------------

/** What an obstacle and a discovery mean for the party. */
const KIND_FACTS: Record<StoryEvent['kind'], string> = {
  obstacle: 'Obstacle: the party must deal with it',
  discovery: 'Discovery: the party can leave it be',
}

/** "Comes up for: every villain", or the villains it suits by name. */
function villainsFact(event: StoryEvent): string {
  const villains = villainsFor(event)
  const who = villains.length === STORY.villains.length ? 'every villain' : villains.join(', ') || 'no villain yet'
  return `Comes up for: ${who}`
}

/** The villains whose quests can meet this event (its "bosses" list and family both fit; see forVillain.ts). */
function villainsFor(event: StoryEvent): string[] {
  return STORY.villains.filter((villain) => isForVillain(event, villainOf(villain, STORY)))
}

/** The location tags the place must have, and must not have. */
function placeFacts(needs: readonly string[], forbids: readonly string[]): string[] {
  const facts: string[] = []
  if (needs.length > 0) facts.push(`Only where there is: ${tagWords(needs)}`)
  if (forbids.length > 0) facts.push(`Never where there is: ${tagWords(forbids)}`)
  return facts
}

/** The scene tags a shared choice needs, and must not have. */
function sceneFacts(needs: readonly string[], forbids: readonly string[]): string[] {
  const facts: string[] = []
  if (needs.length > 0) facts.push(`Shows up in scenes with: ${tagWords(needs)}`)
  if (forbids.length > 0) facts.push(`Never in scenes with: ${tagWords(forbids)}`)
  return facts
}

/** Tags as words, like "holy ground, water" for ["holy_ground", "water"]. */
function tagWords(tags: readonly string[]): string {
  return tags.map(spaced).join(', ')
}

/** "Choice: Bless the shrine (needs Faith 5)". */
function choiceFact(choice: StoryChoice): string {
  const needs = choice.requires === undefined ? '' : ` (needs ${conditionText(choice.requires)})`
  return `Choice: ${shownText(choice.label)}${needs}`
}

// ---------------------------------------------------------------------------
// Conditions in words
// ---------------------------------------------------------------------------

/**
 * A condition in plain words: "Faith 5" for a stat check, or the earlier
 * stop that gives a tag for a tag check. Anything else is "a hidden check".
 */
function conditionText(condition: Condition): string {
  if (typeof condition === 'string') return 'a hidden check'
  const kind = conditionName(condition)
  if (kind === 'stat') return statConditionText(condition)
  if (kind === 'hasTag') return tagConditionText(String(condition.hasTag))
  if (kind === 'all') return (condition.all as Condition[]).map(conditionText).join(' and ')
  return 'a hidden check'
}

/** "Faith 5", or "Faith 5 or less" for an atMost check. */
function statConditionText(condition: Record<string, unknown>): string {
  const stat = statForCode(condition.stat)
  const label = stat ? STAT_INFO[stat].label : String(condition.stat)
  return condition.atMost !== undefined ? `${label} ${condition.atMost} or less` : `${label} ${condition.atLeast}`
}

/** 'an earlier stop that marks the party "wolf friends" (Wolf pack: Howl back)'. */
function tagConditionText(tag: string): string {
  const sources = choicesGivingTag(tag)
  const from = sources.length > 0 ? ` (${sources.join('; ')})` : ''
  return `an earlier stop that marks the party "${spaced(tag)}"${from}`
}

/** "Event title: choice label" for every choice whose outcome gives the quest this tag. */
function choicesGivingTag(tag: string): string[] {
  return STORY.events.flatMap((event) =>
    event.choices.filter((choice) => stepsGiveTag(choice.chosen ?? [], tag)).map((choice) => `${shownText(event.title)}: ${shownText(choice.label)}`),
  )
}

/** True if any step, or any step inside an "if", is { "addTag": tag }. */
function stepsGiveTag(steps: readonly Step[], tag: string): boolean {
  return steps.some((step) => {
    if (typeof step === 'string') return false
    if (step.addTag === tag) return true
    return stepsGiveTag(asSteps(step.then), tag) || stepsGiveTag(asSteps(step.else), tag)
  })
}

/** An "if" effect's then / else list, or none. */
function asSteps(value: unknown): Step[] {
  return Array.isArray(value) ? (value as Step[]) : []
}

// ---------------------------------------------------------------------------
// Text with its blanks marked
// ---------------------------------------------------------------------------

/**
 * What each blank in the story text stands for, in square brackets, since the
 * Info tab shows an event before any quest fills it in: "{villain} waits"
 * reads "[the villain] waits".
 */
const BLANK_WORDS: Words = {
  villain: '[the villain]',
  place: '[a town]',
  voter: '[a hero]',
  voters: '[the heroes]',
  ...Object.fromEntries(LOCATION_BLANKS.map((blank) => [blank, `[${blank}]`])),
  ...Object.fromEntries(
    Object.entries(STAT_CODES).map(([code, stat]) => [bestNameFor(code), `[the hero with the most ${STAT_INFO[stat].label}]`]),
  ),
}

/** The text with every blank shown as what it stands for. */
function shownText(text: string): string {
  return fillBlanks(text, BLANK_WORDS)
}

/** "holy ground" for "holy_ground". */
function spaced(tag: string): string {
  return tag.replaceAll('_', ' ')
}
