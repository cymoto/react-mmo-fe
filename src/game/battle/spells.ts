/**
 * Spells and miracles in battle.
 *
 * Adventurers buy them at the temple (see spellbook.ts):
 * - A spell costs MP. Learning it needs Intelligence, and casting it needs
 *   Agility, so heavy armor (which takes Agility away) makes spells hard to
 *   use unless the caster's Agility is very high.
 * - A miracle costs Divinity. Learning it needs Faith. Heal is the only miracle for now.
 *
 * Every number here is a first guess.
 */
import type { StatName } from '../stats'
import { magicDamageFrom, rollDamage } from './combat'
import type { SeededDice } from '../random'
import { distance, hasLineOfSight, type BattleMap } from './grid'
import type { BattleUnit } from './units'

export type SpellId = 'firebolt' | 'fireball' | 'lightning-bolt' | 'heal'

export interface SpellInfo {
  name: string
  /** A spell (paid with MP, needs Intelligence to learn) or a miracle (paid with Divinity, needs Faith). */
  school: 'spell' | 'miracle'
  /** What the spell is paid with. */
  pays: 'mp' | 'divinity'
  cost: number
  /**
   * How far away the target can be, in steps. 0 would mean only yourself.
   * For an area spell it's how far away the centre can be; for a line spell, how long the line is.
   */
  range: number
  /**
   * Who or what it's cast on:
   * - 'enemy': one enemy (to hurt), 'ally': someone on your side, yourself included (to heal).
   * - 'area': a tile; it hurts every enemy in the 3 x 3 square around it (see aimedSpells.ts).
   * - 'line': a direction; it shoots straight out and hits the first unit in the way (see aimedSpells.ts).
   */
  targets: 'enemy' | 'ally' | 'area' | 'line'
  /** Which number makes it stronger. */
  power: 'spellPower' | 'miraclePower'
  /** What learning it costs at the temple, in copper. */
  price: number
  /** The lowest stats needed to learn it. */
  learnNeeds: Partial<Record<StatName, number>>
  /** The lowest Agility (after armor) needed to cast it in battle. 0 means anyone can. */
  castAgility: number
}

export const SPELLS: Record<SpellId, SpellInfo> = {
  firebolt: {
    name: 'Firebolt',
    school: 'spell',
    pays: 'mp',
    cost: 3,
    range: 3,
    targets: 'enemy',
    power: 'spellPower',
    price: 3_000,
    learnNeeds: { intelligence: 3 },
    castAgility: 3,
  },
  fireball: {
    name: 'Fireball',
    school: 'spell',
    pays: 'mp',
    cost: 6,
    range: 3,
    targets: 'area',
    power: 'spellPower',
    price: 8_000,
    learnNeeds: { intelligence: 5 },
    castAgility: 4,
  },
  'lightning-bolt': {
    name: 'Lightning Bolt',
    school: 'spell',
    pays: 'mp',
    cost: 4,
    range: 8,
    targets: 'line',
    power: 'spellPower',
    price: 5_000,
    learnNeeds: { intelligence: 4 },
    castAgility: 3,
  },
  heal: {
    name: 'Heal',
    school: 'miracle',
    pays: 'divinity',
    cost: 3,
    range: 2,
    targets: 'ally',
    power: 'miraclePower',
    price: 3_000,
    learnNeeds: { faith: 3 },
    castAgility: 0,
  },
}

/** Every spell and miracle, in the order the temple lists them. */
export const SPELL_IDS = Object.keys(SPELLS) as SpellId[]

/** A heal gives back this much, plus 2 for each point of miracle power. */
export const HEAL_BASE = 2
export const HEAL_PER_POWER = 2

/** Of the spells someone has learned, the ones their Agility (after armor) lets them cast. */
export function usableSpells(learned: readonly SpellId[], agility: number): SpellId[] {
  return learned.filter((spell) => agility >= SPELLS[spell].castAgility)
}

/** True if the text is the id of a real spell. Actions come in as plain data, so the rules check. */
export function isSpellId(id: string): id is SpellId {
  return id in SPELLS
}

/** True for spells aimed at a tile or a direction (Fireball, Lightning Bolt) instead of at one unit. */
export function isAimed(spell: SpellId): boolean {
  const { targets } = SPELLS[spell]
  return targets === 'area' || targets === 'line'
}

/**
 * True if the caster knows the spell, can pay for it, and the target is the
 * right side and in range, with no mountain in the way (spells fly over lakes).
 * Aimed spells are cast with aimedSpells.ts instead.
 */
export function canCast(caster: BattleUnit, spell: SpellId, target: BattleUnit, map: BattleMap): boolean {
  if (isAimed(spell)) return false
  const info = SPELLS[spell]
  const rightSide = info.targets === 'ally' ? target.side === caster.side : target.side !== caster.side
  return (
    caster.spells.includes(spell) &&
    caster[info.pays] >= info.cost &&
    rightSide &&
    target.hp > 0 &&
    distance(caster.tile, target.tile) <= info.range &&
    hasLineOfSight(map, caster.tile, target.tile)
  )
}

/** How much a spell would hurt (before the damage roll) or heal the target. Screens show it as a preview. */
export function spellAmount(caster: BattleUnit, spell: SpellId, target: BattleUnit): number {
  const info = SPELLS[spell]
  const power = caster[info.power]
  if (info.targets === 'ally') return Math.min(HEAL_BASE + HEAL_PER_POWER * power, target.maxHp - target.hp)
  return magicDamageFrom(power, target)
}

export interface CastResult {
  caster: BattleUnit
  target: BattleUnit
  /** What happened, for the battle log. */
  line: string
}

/**
 * Casts the spell (check canCast first). Gives back the changed caster and
 * target. When someone casts on themselves, both are the same changed unit.
 */
export function castOn(caster: BattleUnit, spell: SpellId, target: BattleUnit, dice: SeededDice): CastResult {
  const info = SPELLS[spell]
  // Heals give the same every time; damage is rolled up or down (see combat.ts).
  const preview = spellAmount(caster, spell, target)
  const amount = info.targets === 'ally' ? preview : rollDamage(preview, caster, dice)
  const paid = { ...caster, [info.pays]: caster[info.pays] - info.cost }
  const before = caster.id === target.id ? paid : target
  const changed = info.targets === 'ally' ? { ...before, hp: before.hp + amount } : { ...before, hp: Math.max(0, before.hp - amount) }
  const line =
    info.targets === 'ally'
      ? `${caster.name} casts ${info.name} on ${target.name} and heals ${amount}.`
      : `${caster.name} casts ${info.name} on ${target.name} for ${amount}.`
  return { caster: caster.id === target.id ? changed : paid, target: changed, line }
}
