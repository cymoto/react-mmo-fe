/**
 * Battle units: the adventurers and enemies standing on the grid.
 *
 * A unit is plain data, like everything in the game state. It holds the
 * fighting numbers worked out when the battle starts (stats plus gear plus
 * quest stat changes), so the battle rules don't need to look anything up.
 */
import type { Adventurer } from '../adventurers'
import { startingBrain, type AiBrain } from '../ai/brain'
import { attackPower, effectiveStats, gearBonus, physicalDefense, weaponRules, type AmmoKind } from '../gear'
import { maxDivinity, maxMp, STAT_NAMES, type Stats } from '../stats'
import type { DamageKind } from './combat'
import { BOSS_BASE_HP, BOSS_HP_PER_ADVENTURER, BOSSES, ENEMIES, type EnemyStats } from './enemies'
import type { Tile } from './grid'
import { usableSpells, type SpellId } from './spells'
import { BASE_MOVE, AGILITY_PER_EXTRA_MOVE } from '../../config/combat'

// These numbers live in the config files (src/config/), so they're easy to change.
export { BASE_MOVE, AGILITY_PER_EXTRA_MOVE }

export type Side = 'party' | 'enemy'

export interface BattleUnit {
  /** The adventurer's id (like "a3"), "e1", "e2"... for enemies, or "boss". */
  id: string
  side: Side
  name: string
  /** "adventurer", "boss", or the enemy kind like "skeleton". Screens use it to pick a picture. */
  kind: string
  tile: Tile
  hp: number
  maxHp: number
  mp: number
  maxMp: number
  divinity: number
  maxDivinity: number
  /** Physical hit power: Strength (Agility with a dagger) plus weapon. */
  attack: number
  /** Spell power: Intelligence plus gear. */
  spellPower: number
  /** Miracle power: Faith plus gear. */
  miraclePower: number
  /** Cuts physical damage taken: Toughness plus armor. */
  defense: number
  /** Cuts magic damage taken: Wisdom. Also how much MP comes back each turn (half of it). */
  resistance: number
  /** Dodge chance against physical hits. */
  agility: number
  attackKind: DamageKind
  /** How far away a normal attack reaches, in steps (1 = next to you). */
  attackRange: number
  /** The closest a normal attack can hit, in steps. 1 for almost everything; a mortar can't hit anyone within 4. */
  minAttackRange: number
  /** True with a mortar: its shots arc over mountains. */
  arcs: boolean
  /** True with a mortar: this unit can't dodge hits. */
  noDodge: boolean
  /** What each of this adventurer's attacks uses up from the battle's supplies (like 1 arrow), or null. Enemies have none. */
  ammo: { kind: AmmoKind; perAttack: number } | null
  /** How many tiles the unit can walk each turn. */
  moveRange: number
  spells: SpellId[]
  /** True with a sword and shield: enemy hits on this unit bring up the parry arrow game (see parry.ts). */
  canParry: boolean
  /** True with a musket (or for an enemy rifleman): it can't attack on a turn it has walked. */
  cantMoveAndShoot: boolean
  /** True once the unit has walked this turn (or acted, which ends its move too). */
  moved: boolean
  /** True once the unit has attacked, cast or waited this turn. It's greyed out until next turn. */
  acted: boolean
  /** Where the unit stood before walking this turn, so the move can be taken back before acting. */
  movedFrom: Tile | null
  /** An enemy's AI tags and current mode (see src/game/ai). Adventurers are controlled by players, so theirs is null. */
  ai: AiBrain | null
}

export function moveRangeFor(agility: number): number {
  return BASE_MOVE + Math.floor(agility / AGILITY_PER_EXTRA_MOVE)
}

/**
 * An adventurer stepping onto the grid. `hp` is what they have left on the
 * quest; MP and Divinity start full. `bonus` is the quest's stat changes.
 * They fight with their stats after gear (robes raise a stat, armor takes
 * Agility away), plus the quest's changes.
 */
export function unitFromAdventurer(adventurer: Adventurer, hp: number, bonus: Partial<Stats>, tile: Tile): BattleUnit {
  const stats = withBonus(effectiveStats(adventurer), bonus)
  const geared = { ...adventurer, stats }
  const weapon = weaponRules(adventurer)
  const mp = maxMp(stats)
  const divinity = maxDivinity(stats)
  return {
    ...notYetMoved(),
    id: adventurer.id,
    side: 'party',
    name: adventurer.name,
    kind: 'adventurer',
    tile,
    hp,
    maxHp: hp,
    mp,
    maxMp: mp,
    divinity,
    maxDivinity: divinity,
    attack: attackPower(geared),
    spellPower: stats.intelligence + gearBonus(geared, 'spellPower'),
    miraclePower: stats.faith + gearBonus(geared, 'miraclePower'),
    defense: physicalDefense(geared),
    resistance: stats.wisdom,
    agility: stats.agility,
    attackKind: 'physical',
    attackRange: weapon.range,
    minAttackRange: weapon.minRange,
    arcs: weapon.arcs,
    noDodge: weapon.noDodge,
    ammo: weapon.ammo,
    moveRange: moveRangeFor(stats.agility),
    spells: usableSpells(adventurer.spells, stats.agility),
    canParry: weapon.parries,
    cantMoveAndShoot: weapon.cantMoveAndShoot,
    ai: null,
  }
}

/** One enemy of a kind from enemies.ts, at full HP. */
export function enemyUnit(kind: string, id: string, tile: Tile): BattleUnit {
  return unitFromStats(ENEMIES[kind], kind, id, tile)
}

/**
 * The villain as a boss. Its HP grows with the party's size, then changes by
 * `hpPercent` (quest events like "the abbot is weakened" give -10 and so on).
 */
export function bossUnit(villain: string, partySize: number, hpPercent: number, tile: Tile): BattleUnit {
  const baseHp = BOSS_BASE_HP + BOSS_HP_PER_ADVENTURER * partySize
  const hp = Math.max(1, Math.round((baseHp * (100 + hpPercent)) / 100))
  const stats: EnemyStats = { ...ENEMIES.skeleton, ...BOSSES[villain], name: capitalizeFirst(villain), hp }
  return unitFromStats(stats, 'boss', 'boss', tile)
}

function unitFromStats(stats: EnemyStats, kind: string, id: string, tile: Tile): BattleUnit {
  return {
    ...notYetMoved(),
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
    attack: stats.attack,
    spellPower: stats.spellPower,
    miraclePower: stats.miraclePower,
    defense: stats.defense,
    resistance: stats.resistance,
    agility: stats.agility,
    attackKind: stats.attackKind,
    attackRange: stats.range,
    minAttackRange: 1,
    arcs: false,
    noDodge: false,
    ammo: null,
    moveRange: stats.move,
    spells: [...stats.spells],
    canParry: false,
    cantMoveAndShoot: stats.cantMoveAndShoot,
    ai: startingBrain(stats.tags),
  }
}

function notYetMoved(): Pick<BattleUnit, 'moved' | 'acted' | 'movedFrom'> {
  return { moved: false, acted: false, movedFrom: null }
}

/** The stats with the quest's changes added, never below 0. */
function withBonus(stats: Stats, bonus: Partial<Stats>): Stats {
  const result = { ...stats }
  for (const name of STAT_NAMES) result[name] = Math.max(0, stats[name] + (bonus[name] ?? 0))
  return result
}

function capitalizeFirst(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function isAlive(unit: BattleUnit): boolean {
  return unit.hp > 0
}
