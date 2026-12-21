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
import { magicDamageFrom } from './combat'
import { distance } from './grid'
import type { BattleUnit } from './units'

export type SpellId = 'firebolt' | 'heal'

export interface SpellInfo {
  name: string
  /** A spell (paid with MP, needs Intelligence to learn) or a miracle (paid with Divinity, needs Faith). */
  school: 'spell' | 'miracle'
  /** What the spell is paid with. */
  pays: 'mp' | 'divinity'
  cost: number
  /** How far away the target can be, in steps. 0 would mean only yourself. */
  range: number
  /** Who it can be cast on: an enemy (to hurt) or someone on your side, yourself included (to heal). */
  targets: 'enemy' | 'ally'
  /** Which number makes it stronger. */
  power: 'spellPower' | 'miraclePower'
  /** What learning it costs at the temple, in copper, before the Charisma discount. */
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

/** True if the caster knows the spell, can pay for it, and the target is the right side and in range. */
export function canCast(caster: BattleUnit, spell: SpellId, target: BattleUnit): boolean {
  const info = SPELLS[spell]
  const rightSide = info.targets === 'ally' ? target.side === caster.side : target.side !== caster.side
  return (
    caster.spells.includes(spell) &&
    caster[info.pays] >= info.cost &&
    rightSide &&
    target.hp > 0 &&
    distance(caster.tile, target.tile) <= info.range
  )
}

/** How much a spell would hurt or heal the target. Screens show it as a preview. */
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
export function castOn(caster: BattleUnit, spell: SpellId, target: BattleUnit): CastResult {
  const info = SPELLS[spell]
  const amount = spellAmount(caster, spell, target)
  const paid = { ...caster, [info.pays]: caster[info.pays] - info.cost }
  const before = caster.id === target.id ? paid : target
  const changed = info.targets === 'ally' ? { ...before, hp: before.hp + amount } : { ...before, hp: Math.max(0, before.hp - amount) }
  const line =
    info.targets === 'ally'
      ? `${caster.name} casts ${info.name} on ${target.name} and heals ${amount}.`
      : `${caster.name} casts ${info.name} on ${target.name} for ${amount}.`
  return { caster: caster.id === target.id ? changed : paid, target: changed, line }
}
