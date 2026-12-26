/**
 * Unit info: what the popup shows when you pick an adventurer (or click an enemy) in battle.
 *
 * It gathers, as plain text ready to show:
 * - the weapon and armor they're wearing, and what each does,
 * - their stats (after gear: robes raise a stat, armor takes Agility away),
 * - their battle numbers (HP, MP, Divinity, attack and so on), from the unit,
 * - the spells and miracles they've learned, and whether they can cast each one now.
 *
 * The screen only draws this. Keeping it here means the rules for what
 * shows up can be tested without a browser.
 */
import type { Adventurer } from '../../heroes/adventurers'
import { describeBonus, effectiveStats, gearInfo, type GearId } from '../../gear/gear'
import { STAT_INFO, STAT_NAMES } from '../../heroes/stats'
import { BARRIER_BLOCK } from '../../config/miracles'
import { describeAbility } from './abilityText'
import { behaviourLines } from '../ai/brain'
import { hasBarrier } from '../statusEffects/barrier'
import { determinationTurnsOf, hasDetermination } from '../statusEffects/determination'
import { scalesWithPower, SPELLS, type SpellId } from '../magic/spells'
import { focusShare, focusWeaponName, unfocusedPercent } from '../magic/castingFocus'
import { describeCost } from './spellText'
import { HASTE_MOVE } from '../../config/spells'
import { currentMoveRange, isHasted } from '../statusEffects/haste'
import { isPoisoned, poisonDamage, poisonTurnsLeft } from '../statusEffects/poison'
import { isSlowed, slowTurnsLeft } from '../statusEffects/slow'
import { SLOW_MOVE_CUT } from '../../config/combat'
import { troopAsAdventurer, troopKindOf } from '../garrison/troops'
import type { BattleUnit, StructureKind } from '../units'

/** One worn item: its id (the screen uses it to find the picture), name and what it does. */
export interface GearLine {
  id: GearId
  name: string
  detail: string
}

/** A label and its value, like { label: 'HP', value: '12 / 20' }. */
export interface InfoLine {
  label: string
  value: string
}

/** One learned spell or miracle. */
export interface SpellLine {
  id: SpellId
  name: string
  school: 'spell' | 'miracle'
  /** What casting it costs, like "3 MP". */
  cost: string
  /** False when their Agility (after armor) is too low to cast it. */
  canCast: boolean
  /** Why it can't be cast, or "" when it can. */
  note: string
}

export interface UnitInfo {
  name: string
  /** null for enemies, which have no levels. */
  level: number | null
  /** The one weapon they carry. */
  weapon: GearLine | null
  armor: GearLine | null
  stats: InfoLine[]
  battle: InfoLine[]
  spells: SpellLine[]
  /** A special enemy's ability, in words, or null. */
  ability: string | null
}

/** Everything the popup shows for one adventurer on the grid. */
export function unitInfo(adventurer: Adventurer, unit: BattleUnit): UnitInfo {
  return {
    name: adventurer.name,
    level: adventurer.level,
    weapon: gearLine(unit.weapon),
    armor: gearLine(adventurer.gear.armor),
    stats: statLines(adventurer),
    battle: battleLines(unit),
    spells: adventurer.spells.map((spell) => spellLine(spell, unit)),
    ability: null,
  }
}

/**
 * Everything the popup shows for an enemy. Enemies wear no gear and have
 * no six stats (their numbers are set straight on the unit), so it's the
 * battle numbers and any spells they know.
 */
export function enemyInfo(unit: BattleUnit): UnitInfo {
  return {
    name: unit.name,
    level: null,
    weapon: null,
    armor: null,
    stats: [],
    battle: [...battleLines(unit), ...behaviourLines(unit)],
    spells: unit.spells.map((spell) => spellLine(spell, unit)),
    ability: unit.ability ? describeAbility(unit.ability) : null,
  }
}

/**
 * Everything the popup shows for a garrison troop: like an adventurer's, from
 * its gear and stats (see troops.ts), but with no level (troops have none of
 * their own; their garrison's level is already in their numbers). Null for anyone who isn't a troop.
 */
export function troopInfo(unit: BattleUnit): UnitInfo | null {
  const kind = troopKindOf(unit.id)
  if (!kind) return null
  return { ...unitInfo(troopAsAdventurer(kind, unit.id), unit), level: null }
}

/** What each structure is for, in a sentence for the popup. */
const STRUCTURE_PURPOSE: Record<StructureKind, string> = {
  cart: 'The convoy’s cart. Enemies go for it first, and if it’s destroyed the battle is lost.',
  door:
    'A door in the village gate. Nobody can walk through it until raiders break it down; shots and spells fly over the wall.',
}

/** Everything the popup shows for the convoy's cart or a gate door: its HP and defense, and what it's for. */
export function structureInfo(unit: BattleUnit): UnitInfo {
  return {
    name: unit.name,
    level: null,
    weapon: null,
    armor: null,
    stats: [],
    battle: [
      { label: 'HP', value: `${unit.hp} / ${unit.maxHp}` },
      { label: 'Defense', value: String(unit.defense) },
    ],
    spells: [],
    ability: unit.structure ? STRUCTURE_PURPOSE[unit.structure] : null,
  }
}

/** The item's name and what it does, or null for an empty slot. */
function gearLine(id: GearId | null): GearLine | null {
  if (!id) return null
  return { id, name: gearInfo(id).name, detail: describeBonus(id) }
}

/** Each stat after gear, in the usual order. */
function statLines(adventurer: Adventurer): InfoLine[] {
  const stats = effectiveStats(adventurer)
  return STAT_NAMES.map((name) => ({ label: STAT_INFO[name].label, value: String(stats[name]) }))
}

/** The battle numbers, then a line for each lasting effect on the unit (Barrier, Haste, poison...). */
function battleLines(unit: BattleUnit): InfoLine[] {
  return [...numberLines(unit), ...statusEffectLines(unit)]
}

/** HP, MP and Divinity (only if they have any), then attack, defense, how far they walk and how far they hit. */
function numberLines(unit: BattleUnit): InfoLine[] {
  const lines: InfoLine[] = [{ label: 'HP', value: `${unit.hp} / ${unit.maxHp}` }]
  if (unit.maxMp > 0) lines.push({ label: 'MP', value: `${unit.mp} / ${unit.maxMp}` })
  if (unit.maxDivinity > 0) lines.push({ label: 'Divinity', value: `${unit.divinity} / ${unit.maxDivinity}` })
  lines.push(
    { label: 'Attack', value: String(unit.attack) },
    { label: 'Defense', value: String(unit.defense) },
    { label: 'Move', value: String(currentMoveRange(unit)) },
    { label: 'Range', value: rangeText(unit) },
  )
  return lines
}

/** One line for each effect on the unit right now, saying what it does and how many turns it has left. */
function statusEffectLines(unit: BattleUnit): InfoLine[] {
  const lines: InfoLine[] = []
  if (hasBarrier(unit)) lines.push({ label: 'Barrier', value: `-${BARRIER_BLOCK} damage per hit, ${turnsLeft(unit.barrierTurns)} left` })
  if (isHasted(unit)) lines.push({ label: 'Haste', value: `+${HASTE_MOVE} move, ${turnsLeft(unit.hasteTurns)} left` })
  if (isPoisoned(unit)) lines.push({ label: 'Poisoned', value: `-${poisonDamage(unit)} HP each turn, ${turnsLeft(poisonTurnsLeft(unit))} left` })
  if (isSlowed(unit)) lines.push({ label: 'Slowed', value: `-${SLOW_MOVE_CUT} move, ${turnsLeft(slowTurnsLeft(unit))} left` })
  if (hasDetermination(unit)) lines.push({ label: 'Determination', value: `steadier strike and aim, ${turnsLeft(determinationTurnsOf(unit))} left` })
  return lines
}

/** How far the unit's attack reaches: "3", or "5-10" for a mortar, which can't hit anyone close. */
function rangeText(unit: BattleUnit): string {
  return unit.minAttackRange > 1 ? `${unit.minAttackRange}-${unit.attackRange}` : String(unit.attackRange)
}

/** "1 turn" or "3 turns". */
function turnsLeft(turns: number): string {
  return turns === 1 ? '1 turn' : `${turns} turns`
}

/**
 * One learned spell. The unit only carries the spells it can cast (see
 * usableSpells in spells.ts), so a learned spell missing from it is one
 * their Agility after armor is too low for.
 */
function spellLine(spell: SpellId, unit: BattleUnit): SpellLine {
  const info = SPELLS[spell]
  const canCast = unit.spells.includes(spell)
  return {
    id: spell,
    name: info.name,
    school: info.school,
    cost: describeCost(spell),
    canCast,
    note: canCast ? weakNote(spell, unit) : `Needs ${info.castAgility} Agility to cast`,
  }
}

/** "25% strength: no Oak staff in hand" when the unit casts this spell weakly (see castingFocus.ts), or "". */
function weakNote(spell: SpellId, unit: BattleUnit): string {
  const { school } = SPELLS[spell]
  if (!scalesWithPower(spell) || focusShare(unit, school) === 1) return ''
  return `${unfocusedPercent()} strength: no ${focusWeaponName(school).replace(/^an? /, '')} in hand`
}
