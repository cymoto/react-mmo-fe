/**
 * Making enemy battle units: a plain enemy of a kind from enemies.ts, the
 * villain as a boss, and an enemy made tougher or weaker by quest events.
 * Their stats grow with the quest's challenge rating (see challengeRating.ts).
 * What a unit is, is in ../units.ts.
 */
import { startingBrain } from '../ai/brain'
import { BOSS_BASE_HP, BOSS_HP_PER_ADVENTURER, BOSS_PICTURES, BOSSES, ENEMIES, type EnemyStats } from './enemies'
import type { EnemyAbility } from '../abilities/abilities'
import type { Tile } from '../grid'
import { DEFAULT_CHALLENGE_RATING } from '../../config/challengeRating'
import { atChallengeRating } from './challengeRating'
import { freshTurnState, type BattleUnit } from '../units'

/** One enemy of a kind from enemies.ts, at full HP, with its stats for the quest's challenge rating (CR 1 if left out). */
export const enemyUnit = (kind: string, id: string, tile: Tile, challengeRating = DEFAULT_CHALLENGE_RATING): BattleUnit => {
  return unitFromStats(atChallengeRating(ENEMIES[kind], challengeRating), kind, id, tile)
}

/** The id the boss unit always has in a battle (there's one boss at most), so rules can find it. */
export const BOSS_UNIT_ID = 'boss'

/**
 * The villain as a boss. Its HP grows with the party's size, then all its
 * stats grow with the quest's challenge rating (CR 1 if left out), then its
 * HP changes by `hpPercent` (quest events like "the abbot is weakened" give -10 and so on).
 * Anything the villain's line in BOSSES doesn't set comes from a plain skeleton.
 * Its kind is 'boss' (the skeleton lord picture), or its own picture from BOSS_PICTURES (Naeruhn is a 'dragon').
 */
export const bossUnit = (villain: string, partySize: number, hpPercent: number, tile: Tile, challengeRating = DEFAULT_CHALLENGE_RATING): BattleUnit => {
  const atCr1: EnemyStats = { ...ENEMIES.skeleton, ...BOSSES[villain], name: capitalizeFirst(villain), hp: bossBaseHp(partySize) }
  const atCr = atChallengeRating(atCr1, challengeRating)
  // Every boss gets a counter attack (n asked for it).
  const stats = { ...atCr, hp: Math.max(1, scaled(atCr.hp, hpPercent)), counterAttack: true, ability: withSummonRating(atCr.ability, challengeRating) }
  return unitFromStats(stats, bossPicture(villain), BOSS_UNIT_ID, tile)
}

/**
 * A summoner's ability (the lich's) carries the quest's challenge rating, so what it raises
 * is as tough as the rest of the fight. Any other ability (or none) stays as it is.
 */
const withSummonRating = (ability: EnemyAbility | null, challengeRating: number): EnemyAbility | null => {
  return ability?.kind === 'summon' ? { ...ability, challengeRating } : ability
}

/** The picture kind a villain's boss unit is drawn as: its own from BOSS_PICTURES (like Dr Warmachine's train or the dragon), or the skeleton lord's. */
const bossPicture = (villain: string): string => {
  return BOSS_PICTURES[villain] ?? 'boss'
}

/** The boss's HP at CR 1: a base, plus some for each adventurer. */
const bossBaseHp = (partySize: number): number => {
  return BOSS_BASE_HP + BOSS_HP_PER_ADVENTURER * partySize
}

/**
 * An enemy made tougher or weaker by quest events: its HP (full) and its attack
 * and spell power go up or down by these percents, like +20 or -10. HP stays at
 * least 1 and attack at least 0.
 */
export const withPercents = (unit: BattleUnit, hpPercent: number, attackPercent: number): BattleUnit => {
  const maxHp = Math.max(1, scaled(unit.maxHp, hpPercent))
  return {
    ...unit,
    hp: maxHp,
    maxHp,
    attack: Math.max(0, scaled(unit.attack, attackPercent)),
    spellPower: Math.max(0, scaled(unit.spellPower, attackPercent)),
  }
}

/** The number changed by this many percent, rounded: scaled(10, 20) is 12, scaled(10, -10) is 9. */
const scaled = (value: number, percent: number): number => {
  return Math.round((value * (100 + percent)) / 100)
}

/** An enemy (or boss) unit from its stat block. Enemies carry no gear, supplies or MP. */
const unitFromStats = (stats: EnemyStats, kind: string, id: string, tile: Tile): BattleUnit => {
  return {
    ...freshTurnState(),
    id,
    side: 'enemy',
    name: stats.name,
    kind,
    tile,
    hp: stats.hp,
    maxHp: stats.hp,
    mp: 0,
    maxMp: 0,
    divinity: stats.divinity,
    maxDivinity: stats.divinity,
    ...fightingNumbers(stats),
    ammo: null,
    weapon: null,
    ability: stats.ability,
    moveRange: stats.move,
    spells: [...stats.spells],
    canParry: false,
    counterAttack: stats.counterAttack ?? false,
    cantMoveAndShoot: stats.cantMoveAndShoot,
    ai: startingBrain(stats.tags, stats.archetype),
    ...rareTraits(stats),
  }
}

/** How hard the enemy hits and how well it takes hits, straight from its stat block. */
const fightingNumbers = (stats: EnemyStats): Pick<
  BattleUnit,
  'attack' | 'spellPower' | 'miraclePower' | 'defense' | 'resistance' | 'agility' | 'attackKind' | 'attackRange' | 'minAttackRange' | 'arcs' | 'noDodge'
> => {
  return {
    attack: stats.attack,
    spellPower: stats.spellPower,
    miraclePower: stats.miraclePower,
    defense: stats.defense,
    resistance: stats.resistance,
    agility: stats.agility,
    attackKind: stats.attackKind,
    attackRange: stats.range,
    // Only mortarmen have the mortar's rules (a closest range above 1, shots that arc, no dodging).
    minAttackRange: stats.minRange,
    arcs: stats.arcs,
    noDodge: stats.noDodge,
  }
}

/**
 * The fields only a few enemies have. Everyone else leaves them out altogether
 * (the unit's optional fields count as false or none when missing), so saves stay small.
 */
const rareTraits = (stats: EnemyStats): Partial<BattleUnit> => {
  return {
    // Flyers (drakes) fly over mountains and lakes.
    ...(stats.flies ? { flies: true } : {}),
    // People (bandits) are drawn in their outfit; monsters have none.
    ...(stats.outfit ? { outfit: { ...stats.outfit } } : {}),
    // Only the chaos siren has these two.
    ...(stats.passesThroughUnits ? { passesThroughUnits: true } : {}),
    ...(stats.restHeals ? { restHeals: true } : {}),
  }
}

/** "the Bone Abbot" -> "The Bone Abbot". */
const capitalizeFirst = (text: string): string => {
  return text.charAt(0).toUpperCase() + text.slice(1)
}
