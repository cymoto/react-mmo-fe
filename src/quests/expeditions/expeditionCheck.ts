/**
 * The story data check for expeditions (n): mistakes in the events that only an expedition can
 * meet, and expedition effects or conditions where no expedition would ever run them. The story's
 * whole-library check (story/storyCheck.ts) runs it over every event and shared choice, so
 * `npm test` lists each mistake, naming the file, the event and the choice:
 * - a "site" name that isn't in "insides" in expeditions.json, or a site whose every weight is 0,
 * - a "haulFor" or "expeditionFor" that isn't one of the seven resources,
 * - an expedition event with "bosses", a "family" or {villain} (no trip can meet it),
 * - the battle, haul, scout or sneak effect outside a site or haul event (it would do nothing),
 * - scout, sneak, { "battle": "site" }, "scouted" or "siteIs" outside a site,
 * - a "siteIs" for something the event's own site list never holds.
 */
import { RESOURCE_KINDS } from '../../map/resources'
import { hasNoVillain } from '../aid/aidEvents'
import { EXPEDITION_KIND } from '../kinds/questKinds'
import { choicePlace } from '../story/contentChecker'
import { conditionName, innerConditions } from '../story/conditions'
import { effectName } from '../story/effects'
import type { Condition, SharedRule, Step, StoryChoice, StoryEvent } from '../story/types'
import { isExpeditionOnly } from './expeditionEvents'

/** The effects that only do something on an expedition. */
const EXPEDITION_EFFECT_NAMES = ['battle', 'haul', 'scout', 'sneak']

/** "copper, gunpowder, ... or medicine". */
const RESOURCE_WORDS = `${RESOURCE_KINDS.slice(0, -1).join(', ')} or ${RESOURCE_KINDS[RESOURCE_KINDS.length - 1]}`

/** Every expedition mistake in one event, each line naming the event (and the choice). */
export const expeditionEventProblems = (event: StoryEvent): string[] => {
  const where = `events.json, event "${event.id}"`
  const choiceProblems = event.choices.flatMap((choice, index) => usesInChoice(choice, event).map((problem) => `${where}, ${choicePlace(choice, index)}: ${problem}`))
  return [...fieldProblems(event).map((problem) => `${where}: ${problem}`), ...choiceProblems]
}

/** Expedition effects in a shared choice (pieces.json): they'd be added to events that aren't expedition events. */
export const expeditionRuleProblems = (rule: SharedRule): string[] => {
  const named = [...effectsIn(rule.chosen), ...effectsIn(rule.outvoted)].filter((use) => EXPEDITION_EFFECT_NAMES.includes(use.name))
  return [...new Set(named.map((use) => use.name))].map((name) => `pieces.json, shared choice "${rule.id}": effect "${name}" only works in an expedition event, not in a shared choice`)
}

/** Mistakes in the event's own expedition fields: its site, haulFor and expeditionFor, and whether a trip can meet it. */
const fieldProblems = (event: StoryEvent): string[] => {
  const problems: string[] = []
  for (const entry of event.site ?? []) {
    if (!Object.hasOwn(EXPEDITION_KIND.insides, entry.inside)) problems.push(`"site" names "${entry.inside}", which isn’t in "insides" in src/quests/kinds/data/expeditions.json`)
  }
  if (event.site && event.site.length > 0 && event.site.every((entry) => (entry.weight ?? 1) <= 0)) problems.push('every "site" weight is 0, so nothing can be inside')
  if (event.haulFor !== undefined && !isResource(event.haulFor)) problems.push(`"haulFor" needs a resource (${RESOURCE_WORDS}), not "${event.haulFor}"`)
  for (const resource of event.expeditionFor ?? []) {
    if (!isResource(resource)) problems.push(`"expeditionFor" needs resources (${RESOURCE_WORDS}), not "${resource}"`)
  }
  if (isExpeditionOnly(event) && !hasNoVillain(event)) problems.push('no trip can ever meet it: an expedition event can’t have "bosses", a "family" or the {villain} blank')
  return problems
}

/** True for one of the seven resources. */
const isResource = (name: string): boolean => {
  return (RESOURCE_KINDS as readonly string[]).includes(name)
}

/** The expedition effects and conditions a choice uses where they can't work (in the order they're written). */
const usesInChoice = (choice: StoryChoice, event: StoryEvent): string[] => {
  const conditions = [...conditionsIn(choice.requires), ...[...effectsIn(choice.chosen), ...effectsIn(choice.outvoted)].flatMap((use) => use.conditions)]
  const effects = [...effectsIn(choice.chosen), ...effectsIn(choice.outvoted)]
  const problems = [...conditions.flatMap((condition) => conditionProblems(condition, event)), ...effects.flatMap((use) => effectProblems(use, event))]
  // The same problem twice in one choice is listed once.
  return [...new Set(problems)]
}

/** A site condition outside a site, or a siteIs the site never holds. */
const conditionProblems = (condition: Record<string, unknown>, event: StoryEvent): string[] => {
  const name = conditionName(condition)
  if (name !== 'scouted' && name !== 'siteIs') return []
  if (!event.site) return [`the condition "${name}" needs the event to be a site (give it a "site" list)`]
  const holds = event.site.some((entry) => entry.inside === condition.siteIs)
  return name === 'siteIs' && !holds ? [`"siteIs" names "${String(condition.siteIs)}", which this site’s "site" list never holds`] : []
}

/** An expedition effect where it can't work: outside an expedition event, or a site effect outside a site. */
const effectProblems = (use: EffectUse, event: StoryEvent): string[] => {
  if (!EXPEDITION_EFFECT_NAMES.includes(use.name)) return []
  if (!isExpeditionOnly(event)) return [`effect "${use.name}" only works on an expedition: give the event a "site" list or a "haulFor"`]
  const needsSite = use.name === 'scout' || use.name === 'sneak' || use.step.battle === 'site'
  if (!needsSite || event.site) return []
  const what = use.name === 'battle' ? 'effect "battle" with "site"' : `effect "${use.name}"`
  return [`${what} needs the event to be a site (give it a "site" list)`]
}

/** One effect step found in a choice, with the conditions its "if" holds. */
interface EffectUse {
  name: string
  step: Record<string, unknown>
  conditions: Record<string, unknown>[]
}

/** Every effect in a list of steps, looking inside every if's then and else. */
const effectsIn = (steps: unknown): EffectUse[] => {
  if (!Array.isArray(steps)) return []
  return (steps as Step[]).flatMap((step) => {
    if (typeof step === 'string' || typeof step !== 'object' || step === null) return []
    const name = effectName(step) ?? ''
    const conditions = name === 'if' ? conditionsIn(step.if as Condition) : []
    return [{ name, step, conditions }, ...effectsIn(step.then), ...effectsIn(step.else)]
  })
}

/** The condition and every condition inside it (all / any / not), as objects. */
const conditionsIn = (condition: Condition | undefined): Record<string, unknown>[] => {
  if (condition === undefined || typeof condition === 'string') return []
  return [condition, ...innerConditions(condition).flatMap(conditionsIn)]
}
