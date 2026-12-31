/**
 * What a quest choice does, in plain words, for the admin's Quest events list
 * on the Info tab: "everyone heals 15 HP; the reward goes up by 150 copper",
 * or for a check "Pass a Faith check (needs 5: ...): ... Fail: ...".
 *
 * It reads a choice's "chosen" steps (see src/quests/story/effects.ts). Plain
 * narration is left out: this is about what changes, not the story. A step
 * this file doesn't know is shown by its effect name, so nothing is hidden.
 *
 * It is pure: it only reads the steps and the config, and runs nothing.
 */
import { STAT_ROLL_AT_NEED, STAT_ROLL_PER_POINT } from '../config/quests'
import { ENEMIES } from '../config/enemies'
import { STAT_INFO } from '../heroes/stats'
import { RESOURCE_LABELS, type SupplyKind } from '../map/resources'
import { FIGHT_STARTS } from '../quests/story/consequences/battleConsequences'
import { EXPEDITION_KIND } from '../quests/kinds/questKinds'
import { conditionName } from '../quests/story/conditions'
import { effectName } from '../quests/story/effects'
import { codeInBestName, statForCode } from '../quests/story/statCodes'
import type { Condition, Step } from '../quests/story/types'
import { spaced } from './eventWords'

/** A step as an object, the way effects are written in events.json. */
type Fields = Record<string, unknown>

/** What a list of steps does, joined with semicolons, or "no effect" when it only narrates. */
export const outcomeText = (steps: readonly Step[]): string => {
  return partsOf(steps).join('; ') || NO_EFFECT
}

/** Said when a list of steps changes nothing. */
const NO_EFFECT = 'no effect'

/** One phrase per step that does something (narration gives none). */
const partsOf = (steps: readonly Step[]): string[] => {
  return steps.flatMap((step) => {
    const words = stepWords(step)
    return words ? [words] : []
  })
}

/** The steps inside a branch, joined with commas (the branch itself sits between semicolons). */
const branchOutcome = (value: unknown): string => {
  const steps = Array.isArray(value) ? (value as Step[]) : []
  return partsOf(steps).join(', ') || NO_EFFECT
}

/** One step in words, or undefined for narration. */
const stepWords = (step: Step): string | undefined => {
  const name = effectName(step)
  if (typeof step === 'string' || name === 'say') return undefined
  const words = name ? STEP_WORDS[name] : undefined
  return words ? words(step) : `an effect "${Object.keys(step)[0]}"`
}

// ---------------------------------------------------------------------------
// Who
// ---------------------------------------------------------------------------

/** Who a target name means (see src/quests/story/targets.ts). In single player the whole party votes. */
const TARGET_WORDS: Record<string, string> = {
  party: 'everyone',
  voters: 'everyone',
  you: 'everyone',
  nonvoters: 'nobody (only the heroes who voted against it, in multiplayer)',
  random: 'a random hero',
  random_voter: 'a random hero',
  weakest: 'the most hurt hero',
  strongest: 'the strongest hero',
}

/** "everyone", "a random hero" or "the hero with the most Faith" for a step's "to". */
const whoWords = (to: unknown): string => {
  const name = typeof to === 'string' ? to : 'party'
  const stat = statForCode(codeInBestName(name))
  if (stat) return `the hero with the most ${STAT_INFO[stat].label}`
  return TARGET_WORDS[name] ?? name
}

// ---------------------------------------------------------------------------
// Effects
// ---------------------------------------------------------------------------

/** "+2" or "-1". */
const signed = (amount: number): string => {
  return amount > 0 ? `+${amount}` : `${amount}`
}

/** "Faith" for "FAI" (the code itself if it isn't known). */
const statLabel = (code: unknown): string => {
  const stat = statForCode(code)
  return stat ? STAT_INFO[stat].label : String(code)
}

/** "everyone gets +1 Faith for the next battle". */
const statChangeWords = (step: Fields, code: unknown, howLong: string): string => {
  return `${whoWords(step.to)} gets ${signed(Number(step.add))} ${statLabel(code)} ${howLong}`
}

/** "Skeleton" for 1, "Skeletons" for more ("mortarman" becomes "mortarmen"). */
const enemyName = (kind: unknown, count: number): string => {
  const name = ENEMIES[String(kind)]?.name ?? String(kind)
  if (count === 1) return name
  return name.endsWith('man') ? `${name.slice(0, -3)}men` : `${name}s`
}

/** A spawn or remove step's count (1 when it gives none). */
const countOf = (step: Fields): number => {
  return typeof step.count === 'number' ? step.count : 1
}

/** "arrows" or "magic crystals". */
const supplyWords = (kind: unknown): string => {
  return (RESOURCE_LABELS[kind as SupplyKind] ?? String(kind)).toLowerCase()
}

/** FIGHT_STARTS's line, the way it reads inside a sentence: "the enemies will get the first move...". */
const fightStartWords = (start: unknown): string => {
  const line = FIGHT_STARTS[String(start)] ?? `the next battle starts "${String(start)}"`
  return line.charAt(0).toLowerCase() + line.slice(1).replace(/\.$/, '')
}

/** "the reward goes up by 150 copper" or "... goes down by 100 copper". */
const copperWords = (amount: number): string => {
  return amount >= 0 ? `the reward goes up by ${amount} copper` : `the reward goes down by ${-amount} copper`
}

/** Each effect in words, by its name (the same names as the EFFECTS table in effects.ts). */
const STEP_WORDS: Record<string, (step: Fields) => string> = {
  if: (step) => branchWords(step),
  addTag: (step) => `marks the party "${spaced(String(step.addTag))}" for later stops`,
  stat: (step) => statChangeWords(step, step.stat, 'for the rest of the quest'),
  buffNextBattle: (step) => statChangeWords(step, step.buffNextBattle, 'for the next battle'),
  heal: (step) => `${whoWords(step.to)} heals ${Number(step.heal)} HP`,
  hurt: (step) => `${whoWords(step.to)} takes ${Number(step.hurt)} damage`,
  fight: (step) => fightStartWords(step.fight),
  spawn: (step) => `${countOf(step)} more ${enemyName(step.spawn, countOf(step))} in the next battle`,
  remove: (step) => `${countOf(step)} fewer ${enemyName(step.remove, countOf(step))} in the next battle (another minion if there is none)`,
  boss: (step) => `the boss has ${signed(Number(step.boss))}% HP`,
  enemyHp: (step) => `the enemies have ${signed(Number(step.enemyHp))}% HP in the next battle`,
  enemyAttack: (step) => `the enemies have ${signed(Number(step.enemyAttack))}% attack in the next battle`,
  ready: (step) => `${whoWords(step.to)} starts the next battle with their ${String(step.ready)} ready (not in battles yet)`,
  gainSupplies: (step) => `the party gains ${Number(step.amount)} ${supplyWords(step.gainSupplies)}`,
  loseSupplies: (step) => `the party loses ${Number(step.amount)} ${supplyWords(step.loseSupplies)}`,
  copper: (step) => copperWords(Number(step.copper)),
  // Expeditions only (see src/quests/story/consequences/expeditionConsequences.ts).
  battle: (step) => battleWords(step),
  haul: (step) => haulWords(Number(step.haul)),
  scout: () => 'shows exactly what is inside the site and how many, and marks it scouted (its scouted choices show next)',
  sneak: () => 'slips past what is inside the site, for half its bonus and no fight',
}

/** "the haul grows by 20%" or "the haul shrinks by 10%". */
const haulWords = (percent: number): string => {
  return percent >= 0 ? `the haul grows by ${percent}%` : `the haul shrinks by ${-percent}%`
}

/** A fight on an expedition: who with, how it starts, and what winning adds to the haul. */
const battleWords = (step: Fields): string => {
  const starts = [...(step.ambush === true ? ['the enemies moving first'] : []), ...(step.ready === true ? ['the enemies losing their first turn'] : [])]
  const how = starts.map((start) => `, ${start}`).join('')
  if (step.battle === 'site') return `a fight with what is inside the site${how} (winning raises the haul by the site’s bonus; nobody inside: the bonus at once)`
  const bonus = typeof step.bonus === 'number' ? `${step.bonus}%` : `${EXPEDITION_KIND.fightBonusPercent}%`
  return `a fight with ${setEnemyWords(step.battle)}${how} (winning raises the haul by ${bonus})`
}

/** "2 Giant spiders and 1 Bandit" for a battle step's list of enemies. */
const setEnemyWords = (list: unknown): string => {
  const entries = Array.isArray(list) ? (list as Fields[]) : []
  return entries.map((entry) => `${countOf(entry)} ${enemyName(entry.kind, countOf(entry))}`).join(' and ')
}

// ---------------------------------------------------------------------------
// Branches ("if" steps) and their checks
// ---------------------------------------------------------------------------

/**
 * An "if" step: "Pass a Faith check (...): X. Fail: Y" for a roll of the dice,
 * "30% chance: X. Otherwise: Y" for a coin flip, and "If ...: X. Otherwise: Y" for the rest
 * (with no "Otherwise" part when the step has no "else").
 */
const branchWords = (step: Fields): string => {
  const condition = step.if as Condition
  const then = branchOutcome(step.then)
  const otherwise = branchOutcome(step.else)
  const kind = conditionName(condition)
  // A branch with no "else" says nothing for it, except after a roll, where "Fail: no effect" is worth knowing.
  const orElse = step.else === undefined ? '' : `. Otherwise: ${otherwise}`
  if (typeof condition !== 'string' && kind === 'chance') return `${percent(Number(condition.chance))} chance: ${then}${orElse}`
  if (isRoll(condition)) return `Pass ${conditionWords(condition)}: ${then}. Fail: ${otherwise}`
  return `If ${conditionWords(condition)}: ${then}${orElse}`
}

/** True for a check that rolls the dice inside an "if": a stat check with a need and no upper limit, or a stat roll. */
const isRoll = (condition: Condition): boolean => {
  if (typeof condition === 'string') return false
  const kind = conditionName(condition)
  if (kind === 'statChance') return true
  return kind === 'stat' && typeof condition.atLeast === 'number' && condition.atMost === undefined
}

/** "30%" for 0.3. */
const percent = (share: number): string => {
  return `${Math.round(share * 100)}%`
}

/** The odds of a stat check, from src/config/quests.ts: "60% at 5, 10% more or less per point". */
const statRollOdds = (need: number): string => {
  return `${percent(STAT_ROLL_AT_NEED)} at ${need}, ${percent(STAT_ROLL_PER_POINT)} more or less per point`
}

/** " for the hero with the most Faith" when a check's "who" isn't the whole party. */
const whoSuffix = (who: unknown): string => {
  const words = whoWords(who)
  return words === 'everyone' ? '' : ` for ${words}`
}

/** A condition as words that fit after "Pass" or "If". */
const conditionWords = (condition: Condition): string => {
  if (typeof condition === 'string') return `a hidden check "${condition}"`
  const kind = conditionName(condition)
  const words = kind ? CONDITION_WORDS[kind] : undefined
  return words ? words(condition) : 'a hidden check'
}

/** Each condition in words, by its name (the same names as the CONDITIONS table in conditions.ts). */
const CONDITION_WORDS: Record<string, (c: Fields) => string> = {
  stat: (c) => statCheckWords(c),
  statChance: (c) =>
    `${withArticle(statLabel(c.statChance))} roll (${percent(Number(c.base ?? 0))} + ${percent(Number(c.perPoint ?? 0))} per point of the best ${statLabel(c.statChance)})${whoSuffix(c.who)}`,
  chance: (c) => `a ${percent(Number(c.chance))} chance`,
  votes: (c) => `at least ${Number(c.votes)} heroes voted for it (the whole party votes, in single player)`,
  share: () => 'enough of the party voted for it (always, in single player)',
  unanimous: () => 'everyone voted for it (always, in single player)',
  party: (c) => `the party has at least ${Number(c.party)} heroes`,
  hasTag: (c) => `an earlier stop marked the party "${spaced(String(c.hasTag))}"`,
  scouted: (c) => (c.scouted === false ? 'the site wasn’t scouted yet' : 'the site was scouted'),
  siteIs: (c) => `the site holds ${spaced(String(c.siteIs))}`,
  all: (c) => conditionList(c.all).map(conditionWords).join(' and '),
  any: (c) => conditionList(c.any).map(conditionWords).join(' or '),
  not: (c) => `not (${conditionWords(c.not as Condition)})`,
}

/** "a Faith check (needs 5: 60% at 5, ...)" for a roll, or "someone has Faith 3 or less" for a sure check. */
const statCheckWords = (c: Fields): string => {
  const label = statLabel(c.stat)
  if (isRoll(c)) return `${withArticle(label)} check (needs ${Number(c.atLeast)}: ${statRollOdds(Number(c.atLeast))})${whoSuffix(c.who)}`
  const atLeast = c.atLeast === undefined ? '' : ` at least ${Number(c.atLeast)}`
  const atMost = c.atMost === undefined ? '' : ` ${Number(c.atMost)} or less`
  return `someone has ${label}${atLeast}${atMost}`
}

/** "a Faith" or "an Agility": the word with "a" or "an" in front. */
const withArticle = (word: string): string => {
  return /^[AEIOU]/i.test(word) ? `an ${word}` : `a ${word}`
}

/** The inner conditions of all / any, or none. */
const conditionList = (value: unknown): Condition[] => {
  return Array.isArray(value) ? (value as Condition[]) : []
}
