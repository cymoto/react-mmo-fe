/**
 * Spells and miracles in battle.
 *
 * A spell costs MP and anyone with enough Intelligence knows it. A miracle
 * costs Divinity and comes from the adventurer's deity. The deities are
 * placeholders for now (see deities.ts), so each has one stand-in miracle.
 * Every number here is a first guess.
 */
import type { DeityId } from '../deities'
import { magicDamageFrom } from './combat'
import { distance } from './grid'
import type { BattleUnit } from './units'

export type SpellId = 'firebolt' | 'sunlight' | 'moonbeam'

export interface SpellInfo {
  name: string
  /** What the spell is paid with. */
  pays: 'mp' | 'divinity'
  cost: number
  /** How far away the target can be, in steps. 0 would mean only yourself. */
  range: number
  /** Who it can be cast on: an enemy (to hurt) or someone on your side, yourself included (to heal). */
  targets: 'enemy' | 'ally'
  /** Which number makes it stronger. */
  power: 'spellPower' | 'miraclePower'
}

export const SPELLS: Record<SpellId, SpellInfo> = {
  firebolt: { name: 'Firebolt', pays: 'mp', cost: 3, range: 3, targets: 'enemy', power: 'spellPower' },
  sunlight: { name: 'Sunlight', pays: 'divinity', cost: 3, range: 2, targets: 'ally', power: 'miraclePower' },
  moonbeam: { name: 'Moonbeam', pays: 'divinity', cost: 3, range: 3, targets: 'enemy', power: 'miraclePower' },
}

/** You know Firebolt with at least this much Intelligence. */
export const FIREBOLT_INTELLIGENCE = 3

/** The miracle each deity gives. */
export const DEITY_MIRACLES: Record<DeityId, SpellId> = { sun: 'sunlight', moon: 'moonbeam' }

/** A heal gives back this much, plus 2 for each point of miracle power. */
export const HEAL_BASE = 2
export const HEAL_PER_POWER = 2

/** The spells someone with this Intelligence and deity knows. */
export function spellsKnown(intelligence: number, deity: DeityId | null): SpellId[] {
  const spells: SpellId[] = []
  if (intelligence >= FIREBOLT_INTELLIGENCE) spells.push('firebolt')
  if (deity) spells.push(DEITY_MIRACLES[deity])
  return spells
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
