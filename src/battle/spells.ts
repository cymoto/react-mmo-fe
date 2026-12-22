/**
 * Spells and miracles in battle.
 *
 * Adventurers buy them at the temple (see spellbook.ts):
 * - A spell costs MP. Learning it needs Intelligence, and casting it needs
 *   Agility, so heavy armor (which takes Agility away) makes spells hard to
 *   use unless the caster's Agility is very high.
 * - A miracle costs Divinity. Learning it needs Faith. Heal gives back HP;
 *   Barrier makes the target take less damage for a few turns (see barrier.ts).
 *
 * The spells and their numbers live in src/config/spells.ts and
 * src/config/miracles.ts (all first guesses, easy to change).
 */
import { BARRIER_BLOCK, HEAL_BASE, HEAL_PER_POWER, MIRACLE_CONFIG } from '../config/miracles'
import { blockDamage, raiseBarrier } from './barrier'
import { HASTE_MOVE, SPELL_CONFIG } from '../config/spells'
import { hasten } from './haste'
import { revived, revivedHp } from './revive'
import type { StatName } from '../heroes/stats'
import { magicDamageFrom, rollDamage } from './combat'
import type { SeededDice } from '../core/random'
import { distance, hasLineOfSight, type BattleMap } from './grid'
import type { BattleUnit } from './units'

/** Every spell and miracle id, taken from the config files. */
export type SpellId = keyof typeof SPELL_CONFIG | keyof typeof MIRACLE_CONFIG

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
   * - 'wall': an empty tile; ice rises there and on the tiles beside it (see iceWall.ts).
   * - 'fallen': someone on your side who has fallen (see revive.ts).
   */
  targets: 'enemy' | 'ally' | 'area' | 'line' | 'wall' | 'fallen'
  /** Which number makes it stronger. */
  power: 'spellPower' | 'miraclePower'
  /** What learning it costs at the temple, in copper. */
  price: number
  /** The lowest stats needed to learn it. */
  learnNeeds: Partial<Record<StatName, number>>
  /** The lowest Agility (after armor) needed to cast it in battle. 0 means anyone can. */
  castAgility: number
  /**
   * What it does: hurts ('damage'), gives back HP ('heal'), shields an ally ('barrier', see barrier.ts),
   * lets an ally walk farther ('haste', see haste.ts), raises ice ('wall', see iceWall.ts)
   * or brings back a fallen ally ('revive', see revive.ts).
   */
  effect: 'damage' | 'heal' | 'barrier' | 'haste' | 'wall' | 'revive'
}

/** Every spell and miracle, by id (see src/config/spells.ts and miracles.ts). */
export const SPELLS: Record<SpellId, SpellInfo> = { ...SPELL_CONFIG, ...MIRACLE_CONFIG }

/** Every spell and miracle, in the order the shops list them. */
export const SPELL_IDS = Object.keys(SPELLS) as SpellId[]

/** Of the spells someone has learned, the ones their Agility (after armor) lets them cast. */
export function usableSpells(learned: readonly SpellId[], agility: number): SpellId[] {
  return learned.filter((spell) => agility >= SPELLS[spell].castAgility)
}

/** True if the text is the id of a real spell. Actions come in as plain data, so the rules check. */
export function isSpellId(id: string): id is SpellId {
  return id in SPELLS
}

/** True for spells aimed at a tile or a direction (Fireball, Lightning Bolt, Ice Wall) instead of at one unit. */
export function isAimed(spell: SpellId): boolean {
  const { targets } = SPELLS[spell]
  return targets === 'area' || targets === 'line' || targets === 'wall'
}

/**
 * True if the caster knows the spell, can pay for it, and the target is the
 * right side and in range, with no mountain in the way (spells fly over lakes).
 * Aimed spells are cast with aimedSpells.ts instead, and Revive is checked with canRevive in revive.ts.
 */
export function canCast(caster: BattleUnit, spell: SpellId, target: BattleUnit, map: BattleMap): boolean {
  if (isAimed(spell) || SPELLS[spell].targets === 'fallen') return false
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

/**
 * How much a spell would hurt (before the damage roll, after any Barrier) or
 * heal the target. Screens show it as a preview. A Barrier or Haste heals nothing, so it's 0.
 */
export function spellAmount(caster: BattleUnit, spell: SpellId, target: BattleUnit): number {
  const info = SPELLS[spell]
  const power = caster[info.power]
  if (info.effect === 'barrier' || info.effect === 'haste' || info.effect === 'wall') return 0
  if (info.effect === 'revive') return revivedHp(target)
  if (info.effect === 'heal') return Math.min(HEAL_BASE + HEAL_PER_POWER * power, target.maxHp - target.hp)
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
  const paid = { ...caster, [info.pays]: caster[info.pays] - info.cost }
  // When the caster targets themselves, start from the unit that already paid.
  const before = caster.id === target.id ? paid : target
  const { changed, line } = applyEffect(caster, spell, before, dice)
  return { caster: caster.id === target.id ? changed : paid, target: changed, line }
}

/** What the spell does to its target, and the log line that says so. */
function applyEffect(caster: BattleUnit, spell: SpellId, target: BattleUnit, dice: SeededDice): { changed: BattleUnit; line: string } {
  const info = SPELLS[spell]
  const opening = `${caster.name} casts ${info.name} on ${target.name}`
  if (info.effect === 'barrier') {
    return { changed: raiseBarrier(target), line: `${opening}, who takes ${BARRIER_BLOCK} less damage from each hit.` }
  }
  if (info.effect === 'revive') return { changed: revived(target), line: `${opening}, who gets back up with ${revivedHp(target)} HP.` }
  if (info.effect === 'haste') return { changed: hasten(target), line: `${opening}, who can walk ${HASTE_MOVE} tiles farther.` }
  // Heals give the same every time; damage is rolled up or down (see combat.ts), then a Barrier takes some off.
  const preview = spellAmount(caster, spell, target)
  if (info.effect === 'heal') return { changed: { ...target, hp: target.hp + preview }, line: `${opening} and heals ${preview}.` }
  const amount = blockDamage(target, rollDamage(preview, caster, dice))
  return { changed: { ...target, hp: Math.max(0, target.hp - amount) }, line: `${opening} for ${amount}.` }
}
