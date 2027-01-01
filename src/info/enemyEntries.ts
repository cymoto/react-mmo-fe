/**
 * Encyclopedia entries for every kind of enemy, and the line that explains
 * challenge rating above them. The boss entries (bossEntries.ts) reuse the
 * movement, special and behaviour lines, so a boss reads like any other enemy.
 */
import { DODGE_PER_AGILITY } from '../config/combat'
import { DEFAULT_CHALLENGE_RATING, DEFENSE_PER_CR, HP_GROWTH_PER_CR, POWER_PER_CR } from '../config/challengeRating'
import type { EnemyStats } from '../config/enemies'
import { TAG_DESCRIPTIONS } from '../battle/ai/tags'
import { describeAbility } from '../battle/descriptions/abilityText'
import { REST_HEAL_SHARE, REST_SAFE_STEPS } from '../config/restHeal'
import { BOSS_QUEST_KIND } from '../quests/kinds/questKinds'
import { spellNames, type InfoEntry } from './infoEntry'

/** An enemy kind: its fighting numbers, class, what's special about it, and how its AI behaves. */
export const enemyEntry = (kind: string, stats: EnemyStats): InfoEntry => {
  return {
    id: kind,
    name: stats.name,
    facts: [enemyFightingFact(stats), enemyMovementFact(stats), ...enemySpecialFacts(stats), enemyBehaviourFact(stats)],
  }
}

/**
 * What challenge rating (CR) does to enemies, with the numbers from
 * src/config/challengeRating.ts (and the usual quests' CR from bossQuests.json), so the text always matches the rule.
 */
export const challengeRatingIntro = (): string => {
  const hpPercent = Math.round(HP_GROWTH_PER_CR * 100)
  const crPerDefense = Math.round(1 / DEFENSE_PER_CR)
  return (
    `Enemy stats depend on the challenge rating (CR). Usual quests are CR ${BOSS_QUEST_KIND.challengeRating}; an expedition’s CR comes from its risk, and an aid quest’s grows with its cargo. The stats below are at CR ${DEFAULT_CHALLENGE_RATING}. ` +
    `Each CR above 1 adds ${hpPercent}% of the CR 1 HP, +${POWER_PER_CR} attack, spell power and miracle power (only the kinds it has), ` +
    `and +1 defense and resistance every ${crPerDefense} CR.`
  )
}

/** "At CR 1: HP 12 · Attack 3 · Defense 1 · Resistance 0" (or "Magic attack 3" for an enemy whose hits are magic). */
const enemyFightingFact = (stats: EnemyStats): string => {
  const hit = stats.attackKind === 'magic' ? `Magic attack ${stats.spellPower}` : `Attack ${stats.attack}`
  return `At CR ${DEFAULT_CHALLENGE_RATING}: HP ${stats.hp} · ${hit} · Defense ${stats.defense} · Resistance ${stats.resistance}`
}

/** How far it walks and hits, and how its Agility helps it dodge. */
export const enemyMovementFact = (stats: EnemyStats): string => {
  const dodgePercent = Math.round(DODGE_PER_AGILITY * 100)
  return `Moves ${stats.move} · Range ${enemyRangeText(stats)} · Agility ${stats.agility} (dodges ${dodgePercent}% of physical hits for each point it has over the attacker)`
}

/** "3" for an enemy that can hit anyone up to 3 away, "2 to 10" for one (a mortarman) that can't hit anyone closer than 2. */
const enemyRangeText = (stats: EnemyStats): string => {
  return stats.minRange > 1 ? `${stats.minRange} to ${stats.range}` : String(stats.range)
}

/** Only the facts that apply to this kind: its class, ability, shooting rule, spells, and the chaos siren's walking and resting. */
export const enemySpecialFacts = (stats: EnemyStats): string[] => {
  const facts: string[] = []
  if (stats.enemyClass) facts.push(`Class: ${stats.enemyClass}`)
  if (stats.ability) facts.push(`Ability: ${describeAbility(stats.ability)}`)
  if (stats.flies) facts.push('Flies over mountains and lakes, and can land on them')
  if (stats.cantMoveAndShoot) facts.push("Can't move and shoot")
  if (stats.arcs) facts.push('Shells arc over mountains')
  if (stats.noDodge) facts.push("Can't dodge")
  if (stats.spells.length > 0) facts.push(`Casts ${spellNames(stats.spells)}`)
  if (stats.passesThroughUnits) facts.push('Passes through anyone in its way (heroes, troops, other enemies), but must stop on an empty tile')
  if (stats.restHeals) facts.push(restFact())
  return facts
}

/** The chaos siren's rest heal, with the numbers from src/config/restHeal.ts. */
const restFact = (): string => {
  const percent = Math.round(REST_HEAL_SHARE * 100)
  return `Rests: on a turn it neither moves nor attacks, heals ${percent}% of its most HP. Once badly hurt with no hero within ${REST_SAFE_STEPS} steps, it stops running and rests`
}

/** "Behaves: ..." with what each of its AI tags makes it do. */
export const enemyBehaviourFact = (stats: EnemyStats): string => {
  return `Behaves: ${stats.tags.map((tag) => TAG_DESCRIPTIONS[tag]).join(' ')}`
}
