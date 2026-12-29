/**
 * Putting one event in one location for a quest stop.
 *
 * The result is a copy of the event with:
 * - one of the location's words in each blank ({spot}, {path}, {cover}), in its
 *   text, its setup line (what the party notices) and its aftermath line,
 * - any other words given (like {place} and {villain}) filled in too,
 * - its scene tags: the location's tags, the event's tags and its kind together,
 * - the shared choices (like "Leave it be") whose tags fit the scene.
 */
import type { SeededDice } from '../../core/random'
import { fillBlanksDeep, type Words } from './fillBlanks'
import { groupOf } from './pickEvent'
import { fitsTags } from './tagMatch'
import type { ComposedEvent, Location, SharedRule, StoryChoice, StoryEvent } from './types'

/** An event never shows more than 4 choices. */
export const MAX_CHOICES = 4

/** The blanks every location fills, in a fixed order so the same seed picks the same words. */
export const LOCATION_BLANKS = ['spot', 'path', 'cover'] as const

/**
 * One quest stop, ready to show: the event piece with its location's words
 * filled in, plus the shared choices that fit it (see the list at the top of this file).
 */
export const composeEvent = (
  piece: StoryEvent,
  location: Location,
  rules: readonly SharedRule[],
  words: Words,
  dice: SeededDice,
): ComposedEvent => {
  const sceneTags = sceneTagsOf(piece, location)
  const allWords = { ...words, ...pickLocationWords(location, dice) }
  const choices = addSharedChoices(piece.choices, sceneTags, rules)
  return {
    piece: piece.id,
    group: groupOf(piece),
    location: location.id,
    title: fillBlanksDeep(piece.title, allWords),
    text: fillBlanksDeep(piece.text, allWords),
    setup: fillBlanksDeep(piece.setup, allWords),
    aftermath: fillBlanksDeep(piece.aftermath, allWords),
    image: piece.image,
    sceneTags,
    // fillBlanksDeep makes new copies, so the piece from the library is never changed.
    choices: fillBlanksDeep(choices, allWords),
  }
}

/** The location's tags, the event's kind and the event's tags, each once. */
const sceneTagsOf = (piece: StoryEvent, location: Location): string[] => {
  // A Set keeps only one of each tag.
  return [...new Set([...location.tags, piece.kind, ...piece.tags])]
}

/** One word for each blank, picked from the location's lists. */
const pickLocationWords = (location: Location, dice: SeededDice): Words => {
  const words: Words = {}
  for (const blank of LOCATION_BLANKS) {
    words[blank] = dice.pickFrom(location.words[blank])
  }
  return words
}

/**
 * The event's own choices, then the shared choices that fit the scene, in file order,
 * while there's room for more. A shared choice is skipped when the event already has
 * its label, or already has a choice with its main approach (its first tag).
 */
export const addSharedChoices = (
  own: readonly StoryChoice[],
  sceneTags: readonly string[],
  rules: readonly SharedRule[],
): StoryChoice[] => {
  const choices = [...own]
  for (const rule of rules) {
    if (choices.length >= MAX_CHOICES) break
    if (fitsTags(sceneTags, rule.needs, rule.forbids) && !alreadyOffers(choices, rule)) {
      choices.push(choiceOf(rule))
    }
  }
  return choices
}

/** True when the stop already has this shared choice: the same label, or a choice with the same approach tag. */
const alreadyOffers = (choices: readonly StoryChoice[], rule: SharedRule): boolean => {
  const approach = rule.tags?.[0]
  return choices.some((choice) => choice.label === rule.label || (approach !== undefined && !!choice.tags?.includes(approach)))
}

/** The rule as a plain choice: everything but its id, needs and forbids. */
const choiceOf = (rule: SharedRule): StoryChoice => {
  const { id: _id, needs: _needs, forbids: _forbids, ...choice } = rule
  return choice
}
