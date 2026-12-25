/**
 * Spells and miracles in battle.
 *
 * Adventurers buy them at the temple (see spellbook.ts):
 * - A spell costs MP. Learning it needs Intelligence, and casting it needs
 *   Agility, so heavy armor (which takes Agility away) makes spells hard to
 *   use unless the caster's Agility is very high.
 * - A miracle costs Divinity. Learning it needs Faith. Heal gives back HP;
 *   Barrier makes the target take less damage for a few turns (see barrier.ts);
 *   Determination makes the quick-time games easier for a few turns (see determination.ts).
 *
 * The spells and their numbers live in src/config/spells.ts and
 * src/config/miracles.ts (all first guesses, easy to change).
 */
import { BARRIER_BLOCK, HEAL_BASE, HEAL_PER_POWER, MIRACLE_CONFIG } from '../../config/miracles'
import { blockDamage, raiseBarrier } from '../statusEffects/barrier'
import { HASTE_MOVE, SPELL_CONFIG } from '../../config/spells'
import { hasten } from '../statusEffects/haste'
import { steady } from '../statusEffects/determination'
import { revived, revivedHp } from './revive'
import { focusedAmount } from './castingFocus'
import type { StatName } from '../../heroes/stats'
import { magicDamageFrom, poweredAmount, rollDamage } from '../attacks/combat'
import type { SeededDice } from '../../core/random'
import { distance, hasLineOfSight, type BattleMap } from '../grid'
import { withDamageTaken } from '../hitPoints'
import { isStructure } from '../board/structures'
import type { BattleUnit } from '../units'

/** Every spell and miracle id, taken from the config files. */
export type SpellId = keyof typeof SPELL_CONFIG | keyof typeof MIRACLE_CONFIG

/** The two kinds of magic: spells (MP, Intelligence) and miracles (Divinity, Faith). */
export type SpellSchool = 'spell' | 'miracle'

export interface SpellInfo {
  name: string
  /** A spell (paid with MP, needs Intelligence to learn) or a miracle (paid with Divinity, needs Faith). */
  school: SpellSchool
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
   * brings back a fallen ally ('revive', see revive.ts) or makes the quick-time games
   * easier for an ally ('determination', see determination.ts).
   */
  effect: 'damage' | 'heal' | 'barrier' | 'haste' | 'wall' | 'revive' | 'determination'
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

/** True for spells whose amount comes from power (they hurt or heal), so a staff or holy mace makes them stronger (see castingFocus.ts). */
export function scalesWithPower(spell: SpellId): boolean {
  const { effect } = SPELLS[spell]
  return effect === 'damage' || effect === 'heal'
}

/** True for spells aimed at a tile or a direction (Fireball, Lightning Bolt, Ice Wall) instead of at one unit. */
export function isAimed(spell: SpellId): boolean {
  const { targets } = SPELLS[spell]
  return targets === 'area' || targets === 'line' || targets === 'wall'
}

/** True if the caster has learned the spell (and can cast it in their gear) and has the MP or Divinity to pay for it. */
export function knowsAndCanPay(caster: BattleUnit, spell: SpellId): boolean {
  const info = SPELLS[spell]
  return caster.spells.includes(spell) && caster[info.pays] >= info.cost
}

/** The caster after paying the spell's MP or Divinity (check knowsAndCanPay first). */
export function paidFor(caster: BattleUnit, spell: SpellId): BattleUnit {
  const info = SPELLS[spell]
  return { ...caster, [info.pays]: caster[info.pays] - info.cost }
}

/**
 * True if the caster knows the spell, can pay for it, and the target is the
 * right side and in range, with no mountain in the way (spells fly over lakes).
 * A cart or door is never a target: it's not alive, so heals and shields don't work on it.
 * Aimed spells are cast with aimedSpells.ts instead, and Revive is checked with canRevive in revive.ts.
 */
export function canCast(caster: BattleUnit, spell: SpellId, target: BattleUnit, map: BattleMap): boolean {
  if (isAimed(spell) || SPELLS[spell].targets === 'fallen') return false
  return (
    knowsAndCanPay(caster, spell) &&
    isRightSide(caster, spell, target) &&
    !isStructure(target) &&
    target.hp > 0 &&
    distance(caster.tile, target.tile) <= SPELLS[spell].range &&
    hasLineOfSight(map, caster.tile, target.tile)
  )
}

/** Heals and shields go on your own side (yourself included); everything else on the other side. */
function isRightSide(caster: BattleUnit, spell: SpellId, target: BattleUnit): boolean {
  return SPELLS[spell].targets === 'ally' ? target.side === caster.side : target.side !== caster.side
}

/**
 * How much a spell would hurt (before the damage roll, after any Barrier) or
 * heal the target. Screens show it as a preview. A Barrier, Haste, Ice Wall or Determination heals and hurts nobody, so it's 0.
 * A hero without the right weapon (a staff for spells, a holy mace for miracles) only
 * gets a share of the hurt or heal (see castingFocus.ts).
 */
export function spellAmount(caster: BattleUnit, spell: SpellId, target: BattleUnit): number {
  const info = SPELLS[spell]
  const power = caster[info.power]
  if (info.effect === 'barrier' || info.effect === 'haste' || info.effect === 'wall' || info.effect === 'determination') return 0
  if (info.effect === 'revive') return revivedHp(target)
  if (info.effect === 'heal') return Math.min(focusedAmount(caster, info.school, HEAL_BASE + HEAL_PER_POWER * power), target.maxHp - target.hp)
  return focusedAmount(caster, info.school, magicDamageFrom(power, target))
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
 * `power` is how well the casting game went (see castAttempt.ts): a damage
 * spell's damage is multiplied by it. Left out, it's 1 (as for enemy priests).
 */
export function castOn(caster: BattleUnit, spell: SpellId, target: BattleUnit, dice: SeededDice, power = 1): CastResult {
  const paid = paidFor(caster, spell)
  const castOnSelf = caster.id === target.id
  // When the caster targets themselves, start from the unit that already paid.
  const before = castOnSelf ? paid : target
  const { changed, line } = applyEffect(caster, spell, before, dice, power)
  return { caster: castOnSelf ? changed : paid, target: changed, line }
}

/** A spell's effect on its target: the changed target, and the log line that says so. */
interface EffectOutcome {
  changed: BattleUnit
  line: string
}

/** What the spell does to its target, and the log line that says so. */
function applyEffect(caster: BattleUnit, spell: SpellId, target: BattleUnit, dice: SeededDice, power: number): EffectOutcome {
  const info = SPELLS[spell]
  const opening = `${caster.name} casts ${info.name} on ${target.name}`
  if (info.effect === 'barrier') return { changed: raiseBarrier(target), line: `${opening}, who takes ${BARRIER_BLOCK} less damage from each hit.` }
  if (info.effect === 'revive') return { changed: revived(target), line: `${opening}, who gets back up with ${revivedHp(target)} HP.` }
  if (info.effect === 'haste') return { changed: hasten(target), line: `${opening}, who can walk ${HASTE_MOVE} tiles farther.` }
  if (info.effect === 'determination') return { changed: steady(target), line: `${opening}, whose aim and swing are steadier.` }
  if (info.effect === 'heal') return healEffect(caster, spell, target, opening)
  return damageEffect(caster, spell, target, opening, dice, power)
}

/** Heals give the same every time: the preview amount (which never goes past the target's most HP). */
function healEffect(caster: BattleUnit, spell: SpellId, target: BattleUnit, opening: string): EffectOutcome {
  const amount = spellAmount(caster, spell, target)
  return { changed: { ...target, hp: target.hp + amount }, line: `${opening} and heals ${amount}.` }
}

/** Damage is the preview times the cast's power, rolled up or down (see combat.ts), then a Barrier takes some off. */
function damageEffect(caster: BattleUnit, spell: SpellId, target: BattleUnit, opening: string, dice: SeededDice, power: number): EffectOutcome {
  const amount = blockDamage(target, rollDamage(poweredAmount(spellAmount(caster, spell, target), power), caster, dice))
  return { changed: withDamageTaken(target, amount), line: `${opening} for ${amount}.` }
}
