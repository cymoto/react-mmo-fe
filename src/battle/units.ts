/**
 * Battle units: the adventurers and enemies standing on the grid.
 *
 * A unit is plain data, like everything in the game state. It holds the
 * fighting numbers worked out when the battle starts (stats plus gear plus
 * quest stat changes), so the battle rules don't need to look anything up.
 *
 * This file makes units (from an adventurer, an enemy kind or a villain).
 * Losing and gaining HP is in hitPoints.ts.
 */
import type { Adventurer } from '../heroes/adventurers'
import { startingBrain, type AiBrain } from './ai/brain'
import { attackPower, effectiveStats, gearBonus, physicalDefense, weaponRules, type AmmoKind, type GearId } from '../gear/gear'
import { maxDivinity, maxMp, STAT_NAMES, type Stats } from '../heroes/stats'
import type { DamageKind } from './attacks/combat'
import type { BanditArmorId } from '../config/banditArmor'
import { BOSS_BASE_HP, BOSS_HP_PER_ADVENTURER, BOSS_PICTURES, BOSSES, ENEMIES, type EnemyStats } from './enemies/enemies'
import type { EnemyAbility } from './abilities/abilities'
import type { Tile } from './grid'
import { usableSpells, type SpellId } from './magic/spells'
import { BASE_MOVE, AGILITY_PER_EXTRA_MOVE } from '../config/combat'
import { DEFAULT_CHALLENGE_RATING } from '../config/challengeRating'
import { atChallengeRating } from './enemies/challengeRating'

// These numbers live in the config files (src/config/), so they're easy to change.
export { BASE_MOVE, AGILITY_PER_EXTRA_MOVE }

export type Side = 'party' | 'enemy'

export interface BattleUnit {
  /** The adventurer's id (like "a3"), "e1", "e2"... for enemies, or "boss". */
  id: string
  side: Side
  name: string
  /** "adventurer", "boss" (or a villain's own picture, like "dr_warmachine"), or the enemy kind like "skeleton". Screens use it to pick a picture. */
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
  /**
   * The adventurer's own Toughness and Strength (after gear and the quest's changes): a tough, strong
   * fighter's marker wanders less in the strike game (see src/config/strikeGame.ts). Left out for enemies,
   * and in battles saved before the strike game, which counts as 0.
   */
  toughness?: number
  strength?: number
  attackKind: DamageKind
  /** How far away a normal attack reaches, in steps (1 = next to you). */
  attackRange: number
  /** The closest a normal attack can hit, in steps. 1 for almost everything; a mortar can't hit anyone within 4. */
  minAttackRange: number
  /** True with a mortar: its shots arc over mountains. */
  arcs: boolean
  /** True with a mortar: this unit can't dodge hits. */
  noDodge: boolean
  /** How many more of your turns this unit's Barrier miracle lasts (see barrier.ts). 0 means no Barrier. */
  barrierTurns: number
  /** How many more of your turns this unit's Haste spell lasts (see haste.ts). 0 means not hasted. */
  hasteTurns: number
  /**
   * How many more of its side's turns this unit stays poisoned by a giant spider's bite (see poison.ts).
   * 0 or missing (battles saved before poison) means not poisoned.
   */
  poisonTurns?: number
  /**
   * How many more of your turns this unit stays slowed by an ice drake's frost bite (see slow.ts).
   * 0 or missing (battles saved before it) means not slowed.
   */
  slowTurns?: number
  /**
   * True for a flyer (the drakes): it flies over mountains and lakes (see flying.ts).
   * Left out for everyone else, and in battles saved before flying, which counts as false.
   */
  flies?: boolean
  /**
   * How many more of your turns this unit's Determination miracle lasts (see determination.ts).
   * 0 or left out (battles saved before it) means none.
   */
  determinationTurns?: number
  /** What each of this adventurer's attacks uses up from the battle's supplies (like 1 arrow), or null. Enemies have none. */
  ammo: { kind: AmmoKind; perAttack: number } | null
  /** How many tiles the unit can walk each turn. */
  moveRange: number
  spells: SpellId[]
  /** True with a lance and shield: enemy hits on this unit bring up the parry arrow game (see parry.ts). */
  canParry: boolean
  /**
   * True if this unit hits back at a melee attacker (see counterAttack.ts): a hero with a light weapon or
   * the lance and shield (only after parrying every arrow), an enemy with a light weapon, or a boss.
   * Battles saved before counter attacks don't have it, which counts as false.
   */
  counterAttack: boolean
  /** True with a musket (or for an enemy rifleman): it can't attack on a turn it has walked. */
  cantMoveAndShoot: boolean
  /** True once the unit has walked this turn (or acted, which ends its move too). */
  moved: boolean
  /** True once the unit has attacked, cast or waited this turn. It's greyed out until next turn. */
  acted: boolean
  /** Where the unit stood before walking this turn, so the move can be taken back before acting. */
  movedFrom: Tile | null
  /** The adventurer's one weapon (for its picture), or null. Enemies have none here. */
  weapon: GearId | null
  /** A special enemy's ability, like the wraith's life drain (see abilities.ts), or null. Adventurers have none. */
  ability: EnemyAbility | null
  /** An enemy's AI tags and current mode (see src/battle/ai). Adventurers are controlled by players, so theirs is null. */
  ai: AiBrain | null
  /**
   * What the unit wears, for its picture, when there's no adventurer to look it up on:
   * garrison troops (see troops.ts) and human enemies like bandits. Left out for
   * adventurers (their armor is on the adventurer) and for monsters (they have their own sheet).
   */
  outfit?: Outfit | null
  /**
   * Set for a thing rather than a person: the convoy cart or a gate door (see structures.ts).
   * It never acts, blocks its tile for everyone, and only enemies can hit it. Left out for everyone else.
   */
  structure?: StructureKind | null
  /**
   * True if it can walk through tiles where other units stand, though it must stop on an empty tile
   * (the chaos siren, see blocksWalkingFor in structures.ts). Left out for everyone else, which counts as false.
   */
  passesThroughUnits?: boolean
  /**
   * True if it heals at the end of a turn on which it neither walked nor attacked (the chaos siren,
   * see restHeal.ts). Left out for everyone else, which counts as false.
   */
  restHeals?: boolean
}

/** The armor and weapon a unit is drawn in (gear ids, or null for none). */
export interface Outfit {
  /** A troop wears armor from the gear list; a bandit wears bandit armor (src/config/banditArmor.ts), which no player can own. */
  armor: GearId | BanditArmorId | null
  weapon: GearId | null
}

/** The things on a battle map that have HP but aren't people: the convoy's cart and the gate's doors. */
export type StructureKind = 'cart' | 'door'

/** Everything about a unit that comes from its weapon (and its gear's bonuses), worked out when the battle starts. */
interface WeaponStance {
  weapon: GearId | null
  attack: number
  spellPower: number
  miraclePower: number
  defense: number
  attackRange: number
  minAttackRange: number
  arcs: boolean
  noDodge: boolean
  ammo: { kind: AmmoKind; perAttack: number } | null
  canParry: boolean
  counterAttack: boolean
  cantMoveAndShoot: boolean
}

// ---------------------------------------------------------------------------
// Small helpers for any unit
// ---------------------------------------------------------------------------

/** How many tiles a unit with this much Agility walks each turn: BASE_MOVE, plus 1 for every AGILITY_PER_EXTRA_MOVE. */
export function moveRangeFor(agility: number): number {
  return BASE_MOVE + Math.floor(agility / AGILITY_PER_EXTRA_MOVE)
}

/** True while the unit still has HP. A fallen unit stays in the battle with 0 HP. */
export function isAlive(unit: BattleUnit): boolean {
  return unit.hp > 0
}

// ---------------------------------------------------------------------------
// Adventurers
// ---------------------------------------------------------------------------

/**
 * An adventurer stepping onto the grid. `hp` is what they have left on the
 * quest; MP and Divinity start full. `bonus` is the quest's stat changes.
 * They fight with their stats after gear (robes raise a stat, armor takes
 * Agility away), plus the quest's changes.
 */
export function unitFromAdventurer(adventurer: Adventurer, hp: number, bonus: Partial<Stats>, tile: Tile): BattleUnit {
  const stats = withBonus(effectiveStats(adventurer), bonus)
  const mp = maxMp(stats)
  const divinity = maxDivinity(stats)
  return {
    ...freshTurnState(),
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
    ...weaponStance(adventurer, stats),
    resistance: stats.wisdom,
    agility: stats.agility,
    toughness: stats.toughness,
    strength: stats.strength,
    attackKind: 'physical',
    ability: null,
    moveRange: moveRangeFor(stats.agility),
    spells: usableSpells(adventurer.spells, stats.agility),
    ai: null,
  }
}

/** The weapon-made numbers for an adventurer holding their weapon, with these fighting stats. */
function weaponStance(adventurer: Adventurer, stats: Stats): WeaponStance {
  const geared = { ...adventurer, stats }
  const rules = weaponRules(adventurer)
  return {
    weapon: adventurer.gear.weapon,
    attack: attackPower(geared),
    spellPower: stats.intelligence + gearBonus(geared, 'spellPower'),
    miraclePower: stats.faith + gearBonus(geared, 'miraclePower'),
    defense: physicalDefense(geared),
    attackRange: rules.range,
    minAttackRange: rules.minRange,
    arcs: rules.arcs,
    noDodge: rules.noDodge,
    ammo: rules.ammo,
    canParry: rules.parries,
    counterAttack: rules.counters,
    cantMoveAndShoot: rules.cantMoveAndShoot,
  }
}

/** The stats with the quest's changes added, never below 0. */
function withBonus(stats: Stats, bonus: Partial<Stats>): Stats {
  const result = { ...stats }
  for (const name of STAT_NAMES) result[name] = Math.max(0, stats[name] + (bonus[name] ?? 0))
  return result
}

// ---------------------------------------------------------------------------
// Enemies and bosses
// ---------------------------------------------------------------------------

/** One enemy of a kind from enemies.ts, at full HP, with its stats for the quest's challenge rating (CR 1 if left out). */
export function enemyUnit(kind: string, id: string, tile: Tile, challengeRating = DEFAULT_CHALLENGE_RATING): BattleUnit {
  return unitFromStats(atChallengeRating(ENEMIES[kind], challengeRating), kind, id, tile)
}

/**
 * The villain as a boss. Its HP grows with the party's size, then all its
 * stats grow with the quest's challenge rating (CR 1 if left out), then its
 * HP changes by `hpPercent` (quest events like "the abbot is weakened" give -10 and so on).
 * Anything the villain's line in BOSSES doesn't set comes from a plain skeleton.
 * Its kind is 'boss' (the skeleton lord picture), or its own picture from BOSS_PICTURES (Naeruhn is a 'dragon').
 */
export function bossUnit(villain: string, partySize: number, hpPercent: number, tile: Tile, challengeRating = DEFAULT_CHALLENGE_RATING): BattleUnit {
  const atCr1: EnemyStats = { ...ENEMIES.skeleton, ...BOSSES[villain], name: capitalizeFirst(villain), hp: bossBaseHp(partySize) }
  const atCr = atChallengeRating(atCr1, challengeRating)
  // Every boss gets a counter attack (n asked for it).
  const stats = { ...atCr, hp: Math.max(1, scaled(atCr.hp, hpPercent)), counterAttack: true, ability: withSummonRating(atCr.ability, challengeRating) }
  return unitFromStats(stats, bossPicture(villain), 'boss', tile)
}

/**
 * A summoner's ability (the lich's) carries the quest's challenge rating, so what it raises
 * is as tough as the rest of the fight. Any other ability (or none) stays as it is.
 */
function withSummonRating(ability: EnemyAbility | null, challengeRating: number): EnemyAbility | null {
  return ability?.kind === 'summon' ? { ...ability, challengeRating } : ability
}

/** The picture kind a villain's boss unit is drawn as: its own from BOSS_PICTURES (like Dr Warmachine's train or the dragon), or the skeleton lord's. */
function bossPicture(villain: string): string {
  return BOSS_PICTURES[villain] ?? 'boss'
}

/** The boss's HP at CR 1: a base, plus some for each adventurer. */
function bossBaseHp(partySize: number): number {
  return BOSS_BASE_HP + BOSS_HP_PER_ADVENTURER * partySize
}

/**
 * An enemy made tougher or weaker by quest events: its HP (full) and its attack
 * and spell power go up or down by these percents, like +20 or -10. HP stays at
 * least 1 and attack at least 0.
 */
export function withPercents(unit: BattleUnit, hpPercent: number, attackPercent: number): BattleUnit {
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
function scaled(value: number, percent: number): number {
  return Math.round((value * (100 + percent)) / 100)
}

/** An enemy (or boss) unit from its stat block. Enemies carry no gear, supplies or MP. */
function unitFromStats(stats: EnemyStats, kind: string, id: string, tile: Tile): BattleUnit {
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
    attack: stats.attack,
    spellPower: stats.spellPower,
    miraclePower: stats.miraclePower,
    defense: stats.defense,
    resistance: stats.resistance,
    agility: stats.agility,
    attackKind: stats.attackKind,
    attackRange: stats.range,
    // Only mortarmen have the mortar's rules. Enemies carry no supplies, and their weapon is in their stats.
    minAttackRange: stats.minRange,
    arcs: stats.arcs,
    noDodge: stats.noDodge,
    ammo: null,
    weapon: null,
    ability: stats.ability,
    moveRange: stats.move,
    spells: [...stats.spells],
    canParry: false,
    counterAttack: stats.counterAttack ?? false,
    cantMoveAndShoot: stats.cantMoveAndShoot,
    ai: startingBrain(stats.tags, stats.archetype),
    // Flyers (drakes) fly over mountains and lakes; everyone else leaves the field out.
    ...(stats.flies ? { flies: true } : {}),
    // People (bandits) are drawn in their outfit; monsters have none.
    ...(stats.outfit ? { outfit: { ...stats.outfit } } : {}),
    // Only the chaos siren has these; everyone else leaves them out.
    ...(stats.passesThroughUnits ? { passesThroughUnits: true } : {}),
    ...(stats.restHeals ? { restHeals: true } : {}),
  }
}

/** How every unit starts a battle: hasn't walked or acted, and has no Barrier or Haste. */
function freshTurnState(): Pick<BattleUnit, 'moved' | 'acted' | 'movedFrom' | 'barrierTurns' | 'hasteTurns'> {
  return { moved: false, acted: false, movedFrom: null, barrierTurns: 0, hasteTurns: 0 }
}

/** "the Bone Abbot" -> "The Bone Abbot". */
function capitalizeFirst(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}
