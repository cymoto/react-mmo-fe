/**
 * Shape checks for the story files: is each field the right type, is text that must say
 * something not empty, and is every field's name one the game reads? A typo like
 * "forbid" instead of "forbids" would otherwise be quietly ignored, and the event would
 * behave as if the field weren't there.
 *
 * Each function gives back plain problems (no "where"); the content checker
 * (contentChecker.ts) puts the file, event and choice in front of them.
 */
import { isFields, type Fields } from '../kinds/jsonReader'
import { hintFor } from '../../contentCheck/wordHints'

/** Every field an event may have (see StoryEvent in types.ts). "mood" and "timeOfDay" aren't used yet, but come from Quest. */
export const EVENT_FIELDS = ['id', 'title', 'text', 'image', 'setup', 'aftermath', 'kind', 'tags', 'needs', 'forbids', 'weight', 'twin', 'requires', 'bosses', 'family', 'choices', 'mood', 'timeOfDay', 'site', 'haulFor', 'expeditionFor']

/** Every field a choice may have (see StoryChoice in types.ts). */
export const CHOICE_FIELDS = ['label', 'tags', 'requires', 'chosen', 'outvoted']

/** A shared choice in pieces.json "rules" has a choice's fields, plus an id and the scene tags it needs or forbids. */
const RULE_FIELDS = [...CHOICE_FIELDS, 'id', 'needs', 'forbids']

/** Every field a location may have. */
const LOCATION_FIELDS = ['id', 'weight', 'tags', 'words']

/** The fields at the top of events.json, and of pieces.json. "$schema" is for the editor's autocomplete. */
const EVENTS_FILE_FIELDS = ['$schema', 'events', 'places', 'villains', 'enemies']
const PIECES_FILE_FIELDS = ['$schema', '_about', 'tags', 'locations', 'rules', 'villainTags', 'families', 'villainFamilies']

/** Text fields an event must have, with something in them. */
const EVENT_TEXTS = ['title', 'text']

/** Text fields an event may leave out or leave empty ("" means none). */
const EVENT_OPTIONAL_TEXTS = ['image', 'setup', 'aftermath', 'kind', 'twin', 'family', 'mood', 'timeOfDay', 'haulFor']

/** List-of-words fields an event may have. */
const EVENT_WORD_LISTS = ['tags', 'needs', 'forbids', 'bosses', 'expeditionFor']

/** Problems with the shape of one event (not its choices: those are checked one by one). */
export const eventShapeProblems = (event: Fields): string[] => {
  return [
    ...unknownFields(event, EVENT_FIELDS),
    ...idProblems(event),
    ...EVENT_TEXTS.flatMap((key) => neededTextProblems(event, key)),
    ...EVENT_OPTIONAL_TEXTS.flatMap((key) => optionalTextProblems(event, key)),
    ...EVENT_WORD_LISTS.flatMap((key) => wordListProblems(event, key)),
    ...weightProblems(event),
    ...siteProblems(event),
    ...choiceListProblems(event),
  ]
}

/** Problems with the shape of one choice: its label, tags and outcome lists, and any field it doesn't have. */
export const choiceShapeProblems = (choice: Fields): string[] => {
  return [
    ...unknownFields(choice, CHOICE_FIELDS),
    ...neededTextProblems(choice, 'label'),
    ...wordListProblems(choice, 'tags'),
    ...stepListProblems(choice, 'chosen'),
    ...stepListProblems(choice, 'outvoted'),
  ]
}

/** Problems with the shape of a shared choice (a rule): a choice's, plus its id and its needs and forbids lists. */
export const ruleShapeProblems = (rule: Fields): string[] => {
  return [
    ...unknownFields(rule, RULE_FIELDS),
    ...idProblems(rule),
    ...neededTextProblems(rule, 'label'),
    ...['tags', 'needs', 'forbids'].flatMap((key) => wordListProblems(rule, key)),
    ...stepListProblems(rule, 'chosen'),
    ...stepListProblems(rule, 'outvoted'),
  ]
}

/** Problems with the shape of a location: its id, tags and weight, and any field it doesn't have. */
export const locationShapeProblems = (location: Fields): string[] => {
  return [...unknownFields(location, LOCATION_FIELDS), ...idProblems(location), ...wordListProblems(location, 'tags'), ...weightProblems(location)]
}

/** A field at the top of events.json the game doesn't read. Quest names moved out, so that one says where they went. */
export const eventsFileProblems = (file: Fields): string[] => {
  const movedQuests = 'unknown field "quests" (quest names live in src/quests/kinds/data/bossQuests.json now)'
  return unknownFields(file, EVENTS_FILE_FIELDS).map((problem) => (problem.startsWith('unknown field "quests"') ? movedQuests : problem))
}

/** A field at the top of pieces.json the game doesn't read. */
export const piecesFileProblems = (file: Fields): string[] => {
  return unknownFields(file, PIECES_FILE_FIELDS)
}

/** The problem with one step of an outcome (empty narration, or neither text nor an effect), or undefined when it's fine. */
export const stepShapeProblem = (step: unknown): string | undefined => {
  if (typeof step === 'string') return step.trim() === '' ? 'a line of narration is empty' : undefined
  if (isFields(step)) return typeof step.say === 'string' && step.say.trim() === '' ? 'a line of narration is empty' : undefined
  return `a step needs to be text or an effect { ... }, not ${JSON.stringify(step)}`
}

/** 'unknown field "forbid" (did you mean "forbids"?); allowed: ...' for each field not on the list (often a typo). */
const unknownFields = (fields: Fields, allowed: readonly string[]): string[] => {
  return Object.keys(fields)
    .filter((key) => !allowed.includes(key))
    .map((key) => `unknown field "${key}"${hintFor(key, allowed)}`)
}

/** An id must be there, be text, and say something. */
const idProblems = (fields: Fields): string[] => {
  return fields.id === undefined ? ['"id" is missing'] : neededTextProblems(fields, 'id')
}

/** A text field that must be there with something in it. */
const neededTextProblems = (fields: Fields, key: string): string[] => {
  const value = fields[key]
  if (value === undefined) return [`"${key}" is missing`]
  if (typeof value !== 'string') return [`"${key}" needs text in "quotes", not ${JSON.stringify(value)}`]
  return value.trim() === '' ? [`"${key}" is empty`] : []
}

/** A text field that may be left out, or be empty. */
const optionalTextProblems = (fields: Fields, key: string): string[] => {
  const value = fields[key]
  return value === undefined || typeof value === 'string' ? [] : [`"${key}" needs text in "quotes", not ${JSON.stringify(value)}`]
}

/** A field that may be left out, but if it's there must be a list of words like ["undead"]. */
const wordListProblems = (fields: Fields, key: string): string[] => {
  const value = fields[key]
  if (value === undefined) return []
  const isWordList = Array.isArray(value) && value.every((item) => typeof item === 'string')
  return isWordList ? [] : [`"${key}" needs a list of words like ["undead"], not ${JSON.stringify(value)}`]
}

/** A weight may be left out (it's then 1), but if it's there must be a number of 0 or more. */
const weightProblems = (fields: Fields): string[] => {
  return isWeight(fields.weight) ? [] : [`"weight" needs a number of 0 or more, not ${JSON.stringify(fields.weight)}`]
}

/** True for a weight that's left out, or a number of 0 or more. */
const isWeight = (weight: unknown): boolean => {
  return weight === undefined || (typeof weight === 'number' && Number.isFinite(weight) && weight >= 0)
}

/**
 * An expedition site's "site" may be left out, but if it's there must be a list of { "inside": "dragon", "weight": 2 }
 * (whether each name is in expeditions.json is checked by the expedition check, expeditions/expeditionCheck.ts).
 */
const siteProblems = (event: Fields): string[] => {
  const site = event.site
  if (site === undefined) return []
  const fine = Array.isArray(site) && site.length > 0 && site.every(isSiteEntry)
  return fine ? [] : ['"site" needs a list like [{ "inside": "dragon", "weight": 1 }, { "inside": "empty", "weight": 2 }]']
}

/** One "site" entry: an "inside" name, and maybe a weight of 0 or more, and nothing else. */
const isSiteEntry = (entry: unknown): boolean => {
  if (!isFields(entry) || typeof entry.inside !== 'string' || entry.inside.trim() === '') return false
  return isWeight(entry.weight) && Object.keys(entry).every((key) => key === 'inside' || key === 'weight')
}

/** The choices must be a list, and each choice an object. */
const choiceListProblems = (event: Fields): string[] => {
  const choices = event.choices
  if (choices === undefined) return ['"choices" is missing']
  if (!Array.isArray(choices)) return ['"choices" needs a list [ ... ] of choices']
  return choices.flatMap((choice, index) => (isFields(choice) ? [] : [`choice ${index + 1} needs to be an object like { "label": "Help them" }`]))
}

/** An outcome ("chosen" or "outvoted") may be left out, but if it's there must be a list of steps. */
const stepListProblems = (fields: Fields, key: string): string[] => {
  const value = fields[key]
  return value === undefined || Array.isArray(value) ? [] : [`"${key}" needs a list [ ... ] of steps`]
}
