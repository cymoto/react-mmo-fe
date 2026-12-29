/**
 * Encyclopedia entries for the bosses: the villain fought at the end of a quest.
 *
 * The list is built from BOSSES in src/config/enemies.ts, so a boss added
 * there shows up here by itself. Each entry reads like an enemy's (see
 * enemyEntries.ts), plus what only bosses have: HP that grows with the party,
 * a counter attack, and the minions and quest events that come with them.
 */
import { AI_ARCHETYPES, archetypeName } from '../config/aiArchetypes'
import { DEFAULT_CHALLENGE_RATING } from '../config/challengeRating'
import { BOSS_BASE_HP, BOSS_HP_PER_ADVENTURER, BOSSES, ENEMIES, type EnemyStats } from '../config/enemies'
import { enemyLineup } from '../battle/setup/enemyLineup'
import { villainOf } from '../quests/story/forVillain'
import { STORY } from '../quests/story/library'
import { enemyBehaviourFact, enemyMovementFact, enemySpecialFacts } from './enemyEntries'
import { capitalize, type InfoEntry } from './infoEntry'

/** Every boss, in the order BOSSES lists them. */
export const bossEntries = (): InfoEntry[] => {
  return Object.keys(BOSSES).map(bossEntry)
}

/** One boss by its villain name (like "the Bone Abbot"): its numbers, ability, AI, and what its quests bring. */
export const bossEntry = (villain: string): InfoEntry => {
  const stats = bossStats(villain)
  return {
    // The id is the villain's name, so the screen can draw the boss as the battle does.
    id: villain,
    name: capitalize(villain),
    facts: [
      bossFightingFact(stats),
      enemyMovementFact(stats),
      ...enemySpecialFacts(stats),
      COUNTER_FACT,
      archetypeFact(stats),
      enemyBehaviourFact(stats),
      minionsFact(villain),
      ...questFacts(villain),
    ],
  }
}

/** Every boss hits back after a melee hit (bossUnit in src/battle/units.ts gives them all a counter attack). */
const COUNTER_FACT = 'Counter attacks: hits back after a hero’s melee hit'

/**
 * The boss's stats at CR 1, the way the battle builds them (bossUnit in
 * src/battle/units.ts): a plain skeleton's, with the villain's own line on top.
 */
const bossStats = (villain: string): EnemyStats => {
  return { ...ENEMIES.skeleton, ...BOSSES[villain], name: capitalize(villain) }
}

/** "At CR 1: HP 14 + 8 per adventurer · Attack 4 · Defense 2 · Resistance 2" (or "Magic attack 4"). */
const bossFightingFact = (stats: EnemyStats): string => {
  const hit = stats.attackKind === 'magic' ? `Magic attack ${stats.spellPower}` : `Attack ${stats.attack}`
  const hp = `HP ${BOSS_BASE_HP} + ${BOSS_HP_PER_ADVENTURER} per adventurer`
  return `At CR ${DEFAULT_CHALLENGE_RATING}: ${hp} · ${hit} · Defense ${stats.defense} · Resistance ${stats.resistance}`
}

/** "AI: Steady, Attacks Nearest, Single Target. A plain fighter: ..." */
const archetypeFact = (stats: EnemyStats): string => {
  return `AI: ${archetypeName(stats.archetype)}. ${AI_ARCHETYPES[stats.archetype].description}`
}

/** "Brings: Skeleton, Skeleton archer, ..." — every minion kind that fights beside the boss, by name. */
const minionsFact = (villain: string): string => {
  return `Brings: ${minionKinds(villain).map((kind) => ENEMIES[kind].name).join(', ')}`
}

/**
 * A party this big is only used to ask the battle for a long line of
 * minions, so the line goes round the villain's whole minion list at least
 * once and every kind shows up. Not a game number.
 */
const LONG_LINEUP_PARTY = 50

/** The minion kinds the battle brings for this villain, each once, in the battle's order. */
const minionKinds = (villain: string): string[] => {
  const lineup = enemyLineup(villainTags(villain), LONG_LINEUP_PARTY, {})
  // A Set keeps only the first of each kind, in order.
  return [...new Set(lineup)]
}

/** The villain's tags from pieces.json, like ["undead", "sea"]. */
const villainTags = (villain: string): readonly string[] => {
  return villainOf(villain, STORY).tags
}

/** Which event families its quests use and its tags (events with the same tags come up more often). */
const questFacts = (villain: string): string[] => {
  const villainInfo = villainOf(villain, STORY)
  const facts = [`Quest events with: ${villainInfo.families.join(', ')}`]
  if (villainInfo.tags.length > 0) facts.push(`Quest tags: ${villainInfo.tags.join(', ')}`)
  return facts
}
