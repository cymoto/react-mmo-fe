/**
 * Effects for expeditions (see src/quests/expeditions/): they change the trip's haul, its site
 * and the fights at its stops. On any other quest they do nothing (and the story data check
 * reports them outside an expedition event, see expeditions/expeditionCheck.ts).
 *
 * - battle: { "battle": "site" }  a fight with whatever is inside the stop's site (rolled in secret
 *           when the event came up). Add "ambush": true when the party was spotted (the enemies move
 *           first) or "ready": true when it goes in ready (the enemies lose their first turn). An
 *           empty site has nobody to fight: the haul gets its bonus at once.
 *           { "battle": [{ "kind": "bandit", "count": 2 }], "foe": "the toll gang", "bonus": 25 }  a set
 *           fight with these enemies (each can have "name", "hpPercent" and "attackPercent", as in a unique
 *           hero's set battle). "foe" and "bonus" may be left out ("the enemies", fightBonusPercent).
 *           The fight begins when the player presses "Continue"; winning it raises the haul by its bonus.
 * - haul:   { "haul": 20 }  the haul goes up (or, below 0, down) by this percent.
 * - scout:  { "scout": true }  the party sees exactly what's inside and how many, and the site is
 *           marked scouted: "Continue" shows it again, where { "scouted": true } choices can show.
 * - sneak:  { "sneak": true }  the party slips past what's inside, with half the site's bonus and no fight.
 */
import { ENEMIES, isEnemyKind } from '../../../config/enemies'
import type { SetEnemy } from '../../../uniqueHeroes/quests/questTypes'
import { EXPEDITION_KIND } from '../../kinds/questKinds'
import type { ExpeditionFight, ExpeditionRun, SiteRoll } from '../../expeditions/expeditionTypes'
import type { StoryContext } from '../context'
import { needsNumber, numberField, type EffectStep, type EffectType } from './effectType'
import { unknownEnemyProblem } from './enemyNames'

/** What the player reads about how a fight starts, by its start note. */
const START_LINES: Record<string, string> = {
  ambush: 'They get the first move.',
  headstart: 'You go in ready: they lose their first turn.',
}

/** The run's expedition, or undefined on any other quest (then these effects do nothing). */
const expeditionOf = (ctx: StoryContext): ExpeditionRun | undefined => {
  return ctx.run.expedition
}

/** Changes the haul by a percent: "The haul grows by 20%." or "The haul shrinks by 5%." */
const changeHaul = (step: EffectStep, ctx: StoryContext): string | undefined => {
  const expedition = expeditionOf(ctx)
  if (!expedition) return undefined
  const percent = numberField(step, 'haul')
  expedition.haulPercent += percent
  return haulLine(percent)
}

/** "The haul grows by 20%." (also for 0) or "The haul shrinks by 5%." */
export const haulLine = (percent: number): string => {
  return percent >= 0 ? `The haul grows by ${percent}%.` : `The haul shrinks by ${-percent}%.`
}

/** A fight with the site's enemies or a set list, to begin on "Continue". An empty site pays its bonus at once. */
const startFight = (step: EffectStep, ctx: StoryContext): string | undefined => {
  const expedition = expeditionOf(ctx)
  if (!expedition) return undefined
  if (step.battle === 'site') return fightTheSite(step, expedition)
  return noteFight(expedition, setFightOf(step))
}

/** A fight with what's inside the site (and the site is dealt with). Nothing happens once it's been dealt with. */
const fightTheSite = (step: EffectStep, expedition: ExpeditionRun): string | undefined => {
  const site = expedition.site
  if (!site) return undefined
  expedition.site = null
  if (site.enemies.length === 0) {
    expedition.haulPercent += site.bonusPercent
    return `There’s nobody inside. You take what’s lying around (+${site.bonusPercent}% haul).`
  }
  return noteFight(expedition, { foe: site.foe, enemies: site.enemies, start: startsOf(step), bonusPercent: site.bonusPercent })
}

/** The fight from a step with a list of enemies ("battle": [...]). */
const setFightOf = (step: EffectStep): ExpeditionFight => {
  const foe = typeof step.foe === 'string' ? step.foe : 'the enemies'
  return { foe, enemies: enemiesOf(step.battle), start: startsOf(step), bonusPercent: numberField(step, 'bonus', EXPEDITION_KIND.fightBonusPercent) }
}

/** Writes the fight down for "Continue", and says what's coming: "A fight with the wraiths is coming: Wraith ×2." and how it starts. */
const noteFight = (expedition: ExpeditionRun, fight: ExpeditionFight): string => {
  expedition.fight = fight
  const startLines = fight.start.map((start) => START_LINES[start])
  return [`A fight with ${fight.foe} is coming: ${enemyListWords(fight.enemies)}.`, ...startLines].join(' ')
}

/** The start notes a battle step asks for: "ambush" for "ambush": true, "headstart" for "ready": true. */
const startsOf = (step: EffectStep): string[] => {
  return [...(step.ambush === true ? ['ambush'] : []), ...(step.ready === true ? ['headstart'] : [])]
}

/** A list of written enemies ({ kind, count, name... }) as one entry per enemy, each without its count. */
const enemiesOf = (value: unknown): SetEnemy[] => {
  const entries = Array.isArray(value) ? (value as Record<string, unknown>[]) : []
  return entries.flatMap((entry) => {
    const { count, ...enemy } = entry
    const howMany = typeof count === 'number' ? count : 1
    return Array.from({ length: howMany }, () => ({ ...enemy }) as unknown as SetEnemy)
  })
}

/** "Old fire drake and Fire drake ×2": each name once, with how many when there's more than one. */
const enemyListWords = (enemies: readonly SetEnemy[]): string => {
  const counts = new Map<string, number>()
  for (const enemy of enemies) {
    const name = enemy.name ?? ENEMIES[enemy.kind]?.name ?? enemy.kind
    counts.set(name, (counts.get(name) ?? 0) + 1)
  }
  const parts = [...counts].map(([name, count]) => (count === 1 ? name : `${name} ×${count}`))
  return parts.length <= 1 ? (parts[0] ?? 'nobody') : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`
}

/** Shows exactly what's inside and marks the site scouted; "Continue" then shows it again. */
const scoutTheSite = (ctx: StoryContext): string | undefined => {
  const expedition = expeditionOf(ctx)
  if (!expedition) return undefined
  if (!expedition.site) return 'There’s nothing ahead to scout.'
  expedition.scouted = true
  expedition.again = true
  return scoutLine(expedition.site)
}

/** "You scout ahead and see exactly what’s inside: Wraith ×2." or "You scout ahead: there’s nobody inside." */
export const scoutLine = (site: SiteRoll): string => {
  if (site.enemies.length === 0) return 'You scout ahead: there’s nobody inside.'
  return `You scout ahead and see exactly what’s inside: ${enemyListWords(site.enemies)}.`
}

/** Slips past what's inside with half the site's bonus (rounded down), and no fight. */
const sneakPast = (ctx: StoryContext): string | undefined => {
  const expedition = expeditionOf(ctx)
  const site = expedition?.site
  if (!expedition || !site) return undefined
  const bonus = Math.floor(site.bonusPercent / 2)
  expedition.haulPercent += bonus
  expedition.site = null
  if (site.enemies.length === 0) return `There’s nobody to slip past. You help yourselves (+${bonus}% haul).`
  return `You slip past ${site.foe} and help yourselves (+${bonus}% haul).`
}

/** A battle step needs "site" or a list of known enemies, each with a count of 1 or more if it gives one. */
const checkBattle = (step: EffectStep): string[] => {
  if (step.battle === 'site') return []
  if (!Array.isArray(step.battle) || step.battle.length === 0) return ['needs "site" or a list of enemies like [{ "kind": "bandit", "count": 2 }]']
  return (step.battle as unknown[]).flatMap(enemyEntryProblems)
}

/** Problems with one enemy in a battle step's list: an unknown kind, or a count that isn't a whole number of 1 or more. */
const enemyEntryProblems = (entry: unknown): string[] => {
  const fields = typeof entry === 'object' && entry !== null ? (entry as Record<string, unknown>) : {}
  const problems = isEnemyKind(String(fields.kind)) ? [] : [unknownEnemyProblem(String(fields.kind))]
  const count = fields.count
  const badCount = count !== undefined && !(Number.isInteger(count) && (count as number) > 0)
  return badCount ? [...problems, 'needs a count of 1 or more'] : problems
}

/** A scout or sneak is written with true: { "scout": true }. */
const needsTrue = (step: EffectStep, name: string): string[] => {
  return step[name] === true ? [] : [`needs true, like { "${name}": true }`]
}

export const EXPEDITION_EFFECTS: Record<string, EffectType> = {
  /** A fight at this stop: with what's inside the site, or with a list of enemies. */
  battle: { fields: ['ambush', 'ready', 'foe', 'bonus'], check: checkBattle, run: startFight },
  /** The haul goes up or down by a percent. */
  haul: { fields: [], check: (step) => needsNumber(step, 'haul'), run: changeHaul },
  /** See exactly what's inside the site, and mark it scouted. */
  scout: { fields: [], check: (step) => needsTrue(step, 'scout'), run: (_step, ctx) => scoutTheSite(ctx) },
  /** Slip past what's inside, for half its bonus. */
  sneak: { fields: [], check: (step) => needsTrue(step, 'sneak'), run: (_step, ctx) => sneakPast(ctx) },
}
