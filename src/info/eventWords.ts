/**
 * Quest event wording for the Info tab: a condition in plain words ("Faith 5",
 * "an earlier stop that marks the party ..."), and story text with its blanks
 * shown as what they stand for ("[the villain] waits").
 *
 * Used by eventEntries.ts, which lists the events themselves.
 */
import { STAT_INFO } from '../heroes/stats'
import { conditionName } from '../quests/story/conditions'
import { LOCATION_BLANKS } from '../quests/story/composeEvent'
import { fillBlanks, type Words } from '../quests/story/fillBlanks'
import { STORY } from '../quests/story/library'
import { bestNameFor, STAT_CODES, statForCode } from '../quests/story/statCodes'
import type { Condition, Step } from '../quests/story/types'

// ---------------------------------------------------------------------------
// Conditions in words
// ---------------------------------------------------------------------------

/**
 * A condition in plain words: "Faith 5" for a stat check, the earlier stop that
 * gives a tag for a tag check, or an expedition site's scouting or what it holds.
 * Anything else is "a hidden check".
 */
export const conditionText = (condition: Condition): string => {
  if (typeof condition === 'string') return 'a hidden check'
  const kind = conditionName(condition)
  if (kind === 'stat') return statConditionText(condition)
  if (kind === 'hasTag') return tagConditionText(String(condition.hasTag))
  if (kind === 'all') return (condition.all as Condition[]).map(conditionText).join(' and ')
  // Expeditions only: whether the stop's site was scouted, and what it holds.
  if (kind === 'scouted') return condition.scouted === false ? 'the site not scouted yet' : 'the site scouted'
  if (kind === 'siteIs') return `the site holding ${spaced(String(condition.siteIs))}`
  return 'a hidden check'
}

/** "Faith 5", or "Faith 5 or less" for an atMost check. */
const statConditionText = (condition: Record<string, unknown>): string => {
  const stat = statForCode(condition.stat)
  const label = stat ? STAT_INFO[stat].label : String(condition.stat)
  return condition.atMost !== undefined ? `${label} ${condition.atMost} or less` : `${label} ${condition.atLeast}`
}

/** 'an earlier stop that marks the party "wolf friends" (Wolf pack: Howl back)'. */
const tagConditionText = (tag: string): string => {
  const sources = choicesGivingTag(tag)
  const from = sources.length > 0 ? ` (${sources.join('; ')})` : ''
  return `an earlier stop that marks the party "${spaced(tag)}"${from}`
}

/** "Event title: choice label" for every choice whose outcome gives the quest this tag. */
const choicesGivingTag = (tag: string): string[] => {
  return STORY.events.flatMap((event) =>
    event.choices.filter((choice) => stepsGiveTag(choice.chosen ?? [], tag)).map((choice) => `${shownText(event.title)}: ${shownText(choice.label)}`),
  )
}

/** True if any step, or any step inside an "if", is { "addTag": tag }. */
const stepsGiveTag = (steps: readonly Step[], tag: string): boolean => {
  return steps.some((step) => {
    if (typeof step === 'string') return false
    if (step.addTag === tag) return true
    return stepsGiveTag(asSteps(step.then), tag) || stepsGiveTag(asSteps(step.else), tag)
  })
}

/** An "if" effect's then / else list, or none. */
const asSteps = (value: unknown): Step[] => {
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
export const shownText = (text: string): string => {
  return fillBlanks(text, BLANK_WORDS)
}

/** "holy ground" for "holy_ground". */
export const spaced = (tag: string): string => {
  return tag.replaceAll('_', ' ')
}
