/**
 * Encyclopedia entries for every quest event: the little scenes a quest stops
 * at, read from src/quests/story/data/events.json through the story loader
 * (STORY), so only events that passed the loader's checks are listed.
 *
 * There are a lot of them, so they come in groups: the events any villain's
 * quest can meet, then one group per minion family (skeletons, automatons...),
 * whose events only come up when the quest's villain brings that family.
 * The events only expeditions meet (sites and hauls) have a group of their own.
 * The last group is the shared choices any event can get when the scene fits.
 *
 * Some scenes come in look-alike versions (events with the same "twin" group,
 * like the kind and the dark Wayside shrine): the party can't tell them apart,
 * and a quest meets only one. They share one entry that lists each version.
 *
 * Only admins see this section, so it gives away what every choice does.
 * How a condition and the story text read in words is in eventWords.ts, and
 * what a choice does in outcomeWords.ts.
 */
import { isForVillain, villainOf } from '../quests/story/forVillain'
import { STORY } from '../quests/story/library'
import type { SharedRule, SiteChance, StoryChoice, StoryEvent } from '../quests/story/types'
import { isExpeditionOnly } from '../quests/expeditions/expeditionEvents'
import { RESOURCE_LABELS, type ResourceKind } from '../map/resources'
import { conditionText, shownText, spaced } from './eventWords'
import { capitalize, type InfoEntry, type InfoGroup } from './infoEntry'
import { outcomeText } from './outcomeWords'

/** Every event in its group, then the shared choices. */
export const eventGroups = (): InfoGroup[] => {
  return [...eventGroupsByFamily(), sharedChoicesGroup()]
}

/**
 * One quest scene: its kind, text, who it's for, where it happens, and its
 * choices with what each does. A scene with look-alike twins lists every version.
 * The entry's id is its first version's, like "event-shrine".
 */
export const eventEntry = (event: StoryEvent): InfoEntry => {
  const versions = versionsOf(event)
  return {
    id: `event-${versions[0].id}`,
    name: shownText(event.title),
    picture: event.image || undefined,
    facts: versions.length === 1 ? versionFacts(event) : twinFacts(versions),
  }
}

/** Every event in the same twin group as this one, in events.json order (just itself when it has no twins). */
const versionsOf = (event: StoryEvent): StoryEvent[] => {
  return STORY.events.filter((each) => twinGroupOf(each) === twinGroupOf(event))
}

/** The event's twin group, or its own id when it has none (the same rule as pickEvent.ts). */
const twinGroupOf = (event: StoryEvent): string => {
  return event.twin ?? event.id
}

/** True for the first version of its scene: the one whose entry stands for all of them. */
const isFirstVersion = (event: StoryEvent): boolean => {
  return versionsOf(event)[0] === event
}

/** One version's facts: what it is, then a line per choice. */
const versionFacts = (event: StoryEvent): string[] => {
  return [...aboutFacts(event), ...event.choices.map(choiceFact)]
}

/** What an event is, before its choices: kind, text, villains, places, and any earlier stop it needs. */
const aboutFacts = (event: StoryEvent): string[] => {
  return [
    KIND_FACTS[event.kind],
    shownText(event.text),
    ...(isExpeditionOnly(event) ? expeditionFacts(event) : [villainsFact(event)]),
    ...likelierFacts(event),
    ...placeFacts(event.needs, event.forbids),
    ...(event.requires === undefined ? [] : [`Only after ${conditionText(event.requires)}`]),
  ]
}

/**
 * A scene with look-alike versions: the facts every version shares once, then
 * each version under a "Version 1 of 2" line, with only its own facts and its choices.
 */
const twinFacts = (versions: readonly StoryEvent[]): string[] => {
  const shared = aboutFacts(versions[0]).filter((fact) => versions.every((version) => aboutFacts(version).includes(fact)))
  const count = versions.length
  return [
    ...shared,
    `${count} versions that look the same: a quest meets only one of them, picked at random.`,
    ...versions.flatMap((version, index) => [
      `Version ${index + 1} of ${count} (${version.id})`,
      ...aboutFacts(version).filter((fact) => !shared.includes(fact)),
      ...version.choices.map(choiceFact),
    ]),
  ]
}

/** A shared choice (like "Leave it be"): the scenes it shows up in, and what it needs. */
export const sharedChoiceEntry = (rule: SharedRule): InfoEntry => {
  return {
    id: `choice-${rule.id}`,
    name: shownText(rule.label),
    facts: [
      ...sceneFacts(rule.needs ?? [], rule.forbids ?? []),
      ...(rule.requires === undefined ? [] : [`Needs ${conditionText(rule.requires)}`]),
      `Does: ${outcomeText(rule.chosen ?? [])}`,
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
/** The key for the events only expeditions meet: sites and hauls. */
const EXPEDITIONS_GROUP = 'expeditions'

/** The event groups: any villain first, then each family in the order events.json first uses it. A twin scene goes in its first version's group. */
const eventGroupsByFamily = (): InfoGroup[] => {
  const keys = [ANY_VILLAIN_GROUP, SOME_VILLAINS_GROUP, EXPEDITIONS_GROUP, ...new Set(STORY.events.flatMap((e) => (e.family ? [e.family] : [])))]
  return keys
    .map((key) => ({ ...groupHeading(key), id: `events-${key}`, entries: STORY.events.filter((e) => isFirstVersion(e) && groupKeyOf(e) === key).map(eventEntry) }))
    .filter((group) => group.entries.length > 0)
}

/** Which group an event goes in: expeditions for a site or haul, else its family, or any / some villains when it has none. */
const groupKeyOf = (event: StoryEvent): string => {
  if (isExpeditionOnly(event)) return EXPEDITIONS_GROUP
  if (event.family) return event.family
  return villainsFor(event).length === STORY.villains.length ? ANY_VILLAIN_GROUP : SOME_VILLAINS_GROUP
}

/** A group's title and the line under it. */
const groupHeading = (key: string): { title: string; intro?: string } => {
  if (key === ANY_VILLAIN_GROUP) return { title: 'Any villain', intro: 'These can come up on any quest.' }
  if (key === SOME_VILLAINS_GROUP) return { title: 'Some villains', intro: 'Only on the quests of the villains each one names.' }
  if (key === EXPEDITIONS_GROUP) return { title: 'Expeditions', intro: 'Only on expeditions: the sites, with what could be inside, and each resource’s haul event at a trip’s last stop.' }
  return { title: capitalize(key), intro: `Only on quests whose villain brings ${key}: ${villainsUsingFamily(key).join(', ')}` }
}

/** The villains whose quests use this minion family. */
const villainsUsingFamily = (family: string): string[] => {
  return STORY.villains.filter((villain) => villainOf(villain, STORY).families.includes(family))
}

/** The shared choices, as the last group. */
const sharedChoicesGroup = (): InfoGroup => {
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
const villainsFact = (event: StoryEvent): string => {
  const villains = villainsFor(event)
  const who = villains.length === STORY.villains.length ? 'every villain' : villains.join(', ') || 'no villain yet'
  return `Comes up for: ${who}`
}

/** For a site or haul event: only expeditions meet it, what a site could hold (with its odds), and which resource a haul is for. */
const expeditionFacts = (event: StoryEvent): string[] => {
  const facts = ['Comes up for: expeditions only']
  if (event.site) facts.push(`A site: what is inside is rolled in secret: ${siteOdds(event.site)}`)
  if (event.haulFor) facts.push(`The haul event at the last stop of a trip for: ${resourceLabel(event.haulFor)}`)
  return facts
}

/** "ghosts (3 in 4), empty (1 in 4)": each thing a site could hold, with its share of the weights. */
const siteOdds = (site: readonly SiteChance[]): string => {
  const total = site.reduce((sum, entry) => sum + (entry.weight ?? 1), 0)
  return site.map((entry) => `${spaced(entry.inside)} (${entry.weight ?? 1} in ${total})`).join(', ')
}

/** "Likelier on expeditions for: Reverence, Medicine", for an event with "expeditionFor". */
const likelierFacts = (event: StoryEvent): string[] => {
  const resources = event.expeditionFor ?? []
  return resources.length > 0 ? [`Likelier on expeditions for: ${resources.map(resourceLabel).join(', ')}`] : []
}

/** "Magic crystals" for "crystals" (the name itself if it isn't a resource). */
const resourceLabel = (resource: string): string => {
  return RESOURCE_LABELS[resource as ResourceKind] ?? resource
}

/** The villains whose quests can meet this event (its "bosses" list and family both fit; see forVillain.ts). */
const villainsFor = (event: StoryEvent): string[] => {
  return STORY.villains.filter((villain) => isForVillain(event, villainOf(villain, STORY)))
}

/** The location tags the place must have, and must not have. */
const placeFacts = (needs: readonly string[], forbids: readonly string[]): string[] => {
  const facts: string[] = []
  if (needs.length > 0) facts.push(`Only where there is: ${tagWords(needs)}`)
  if (forbids.length > 0) facts.push(`Never where there is: ${tagWords(forbids)}`)
  return facts
}

/** The scene tags a shared choice needs, and must not have. */
const sceneFacts = (needs: readonly string[], forbids: readonly string[]): string[] => {
  const facts: string[] = []
  if (needs.length > 0) facts.push(`Shows up in scenes with: ${tagWords(needs)}`)
  if (forbids.length > 0) facts.push(`Never in scenes with: ${tagWords(forbids)}`)
  return facts
}

/** Tags as words, like "holy ground, water" for ["holy_ground", "water"]. */
const tagWords = (tags: readonly string[]): string => {
  return tags.map(spaced).join(', ')
}

/** "Choice: Bless the shrine (needs Faith 5): everyone heals 10 HP; ...". */
const choiceFact = (choice: StoryChoice): string => {
  const needs = choice.requires === undefined ? '' : ` (needs ${conditionText(choice.requires)})`
  return `Choice: ${shownText(choice.label)}${needs}: ${outcomeText(choice.chosen ?? [])}`
}
