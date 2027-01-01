/**
 * The whole-library story check: mistakes that only show when every event is looked at
 * together, or that need the real files to find. The loader (loadStory.ts) checks each
 * event on its own; this looks across all of them, and finds:
 * - two events with the same id,
 * - a twin group with only one event in it (a "twin" with nobody to be a twin of),
 * - a picture that isn't in public/art/events/,
 * - an event no quest can ever meet: no villain's quests fit it and aid quests can't meet it,
 *   or it needs a run tag that no choice ever gives (and the same for a choice that needs one),
 * - a villain with no stat block in BOSSES (src/config/bosses.ts), and a stat block for no villain,
 * - mistakes in expedition events, and expedition effects where no trip runs them (see expeditions/expeditionCheck.ts).
 *
 * The content report (src/contentCheck/contentReport.ts) runs it over the real files, so `npm test`
 * and `npm run check-content` list every mistake,
 * one line each, naming the file, the event and the choice.
 *
 * What counts as a real picture or boss stat block is handed in (StoryKnownNames), so this
 * stays free of files: the test looks at the real folders.
 */
import { isAidEvent } from '../aid/aidEvents'
import { expeditionEventProblems, expeditionRuleProblems } from '../expeditions/expeditionCheck'
import { choicePlace } from './contentChecker'
import { isForVillain, villainOf } from './forVillain'
import type { Condition, Step, StoryChoice, StoryEvent, StoryLibrary } from './types'

/** What the story may name that lives outside the story files. */
export interface StoryKnownNames {
  /** True for a picture name in public/art/events/, like "wolves" (wolves.png). */
  hasEventImage: (name: string) => boolean
  /** The villains with a stat block in BOSSES (src/config/bosses.ts). */
  bossesWithStats: readonly string[]
}

/** Every mistake across the whole library, in plain words (none: an empty list). */
export const storyLibraryProblems = (library: StoryLibrary, known: StoryKnownNames): string[] => {
  const given = runTagsGiven(library)
  const eventProblems = library.events.flatMap((event) => {
    const where = `events.json, event "${event.id}"`
    return [
      ...sameIdProblems(event, library).map((problem) => `${where}: ${problem}`),
      ...loneTwinProblems(event, library).map((problem) => `${where}: ${problem}`),
      ...pictureProblems(event, known).map((problem) => `${where}: ${problem}`),
      ...unreachableProblems(event, library, given).map((problem) => `${where}: ${problem}`),
      ...event.choices.flatMap((choice, index) => hiddenChoiceProblems(choice, given).map((problem) => `${where}, ${choicePlace(choice, index)}: ${problem}`)),
      // Expedition events, and expedition effects anywhere else (see expeditions/expeditionCheck.ts).
      ...expeditionEventProblems(event),
    ]
  })
  const ruleProblems = library.rules.flatMap((rule) => [
    ...hiddenChoiceProblems(rule, given).map((problem) => `pieces.json, shared choice "${rule.id}": ${problem}`),
    ...expeditionRuleProblems(rule),
  ])
  return [...eventProblems, ...ruleProblems, ...bossStatProblems(library, known)]
}

/** "another event has the same id" when one does (said once for each event that shares it, after the first). */
const sameIdProblems = (event: StoryEvent, library: StoryLibrary): string[] => {
  const first = library.events.find((other) => other.id === event.id)
  return first !== event ? ['another event has the same id (each event needs its own)'] : []
}

/** A twin group needs two events or more: a quest meets one of each group, so a lone "twin" is likely a typo. */
const loneTwinProblems = (event: StoryEvent, library: StoryLibrary): string[] => {
  if (event.twin === undefined) return []
  const twins = library.events.filter((other) => other.twin === event.twin)
  return twins.length < 2
    ? [`it’s the only event in the twin group "${event.twin}" (a twin needs at least one other event with the same "twin"; leave "twin" out if it has none)`]
    : []
}

/** The event's picture must be a file in public/art/events/ ("" means no picture). */
const pictureProblems = (event: StoryEvent, known: StoryKnownNames): string[] => {
  if (event.image === '' || known.hasEventImage(event.image)) return []
  return [`the picture "${event.image}" isn’t in public/art/events/ (it needs a file named ${event.image}.png)`]
}

/** An event that can come up (weight above 0) but that no quest could ever meet. */
const unreachableProblems = (event: StoryEvent, library: StoryLibrary, given: ReadonlySet<string>): string[] => {
  // Weight 0 turns an event off on purpose, so it isn't a mistake that nobody meets it.
  if (event.weight === 0) return []
  const problems: string[] = []
  const someVillainFits = library.villains.some((villain) => isForVillain(event, villainOf(villain, library)))
  if (!someVillainFits && !isAidEvent(event)) {
    problems.push('no quest can ever meet it: no villain’s quests fit its "bosses" and "family" (see villainFamilies in pieces.json), and aid quests only meet events with neither')
  }
  for (const tag of missingTags(event.requires, given)) {
    problems.push(`no quest can ever meet it: it needs the run tag "${tag}", which no choice gives with { "addTag": "${tag}" }`)
  }
  return problems
}

/** A choice that needs a run tag no choice gives can never show. */
const hiddenChoiceProblems = (choice: StoryChoice, given: ReadonlySet<string>): string[] => {
  return missingTags(choice.requires, given).map((tag) => `no quest can ever show it: it needs the run tag "${tag}", which no choice gives with { "addTag": "${tag}" }`)
}

/** The run tags a condition must have that nothing gives. */
const missingTags = (condition: Condition | undefined, given: ReadonlySet<string>): string[] => {
  return condition === undefined ? [] : neededTags(condition).filter((tag) => !given.has(tag))
}

/**
 * The run tags a condition can't be true without: a hasTag, or one inside an "all".
 * (One inside an "any" or a "not" isn't needed for sure, so it's left alone.)
 */
const neededTags = (condition: Condition): string[] => {
  if (typeof condition === 'string') return []
  if (typeof condition.hasTag === 'string') return [condition.hasTag]
  if (Array.isArray(condition.all)) return (condition.all as Condition[]).flatMap(neededTags)
  return []
}

/** Every run tag some choice (an event's or a shared one) gives with addTag, anywhere in its outcomes. */
const runTagsGiven = (library: StoryLibrary): Set<string> => {
  const choices = [...library.events.flatMap((event) => event.choices), ...library.rules]
  return new Set(choices.flatMap((choice) => [...tagsAddedBy(choice.chosen), ...tagsAddedBy(choice.outvoted)]))
}

/** The tags a list of steps adds, looking inside every if's then and else. */
const tagsAddedBy = (steps: unknown): string[] => {
  if (!Array.isArray(steps)) return []
  return (steps as Step[]).flatMap((step) => {
    if (typeof step === 'string') return []
    if (typeof step.addTag === 'string') return [step.addTag]
    return [...tagsAddedBy(step.then), ...tagsAddedBy(step.else)]
  })
}

/** Every villain needs a stat block in BOSSES, and every stat block needs a villain (a typo in either gives a plain boss). */
const bossStatProblems = (library: StoryLibrary, known: StoryKnownNames): string[] => {
  const noStats = library.villains
    .filter((villain) => !known.bossesWithStats.includes(villain))
    .map((villain) => `events.json, villain "${villain}": has no stat block in BOSSES (src/config/bosses.ts), so it would fight like a plain skeleton`)
  const noVillain = known.bossesWithStats
    .filter((boss) => !library.villains.includes(boss))
    .map((boss) => `src/config/bosses.ts: BOSSES has "${boss}", which isn’t one of the villains in events.json`)
  return [...noStats, ...noVillain]
}
