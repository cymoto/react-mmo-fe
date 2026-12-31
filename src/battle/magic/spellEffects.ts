/**
 * What casting a spell or miracle does: how much it hurts or heals (spellAmount,
 * also the screen's preview), and the cast itself (castOn), which pays the cost
 * and changes the target. Barrier, Haste, Revive and Determination hand off to
 * their own files.
 *
 * Which spells there are, who can cast them and on whom is in spells.ts.
 * Fireball, Lightning Bolt and Ice Wall are aimed at a tile instead (see aimedSpells.ts).
 */
import { BARRIER_BLOCK, HASTE_MOVE, HEAL_AMOUNTS, HEAL_BASE, HEAL_PER_POWER } from '../../config/miracles'
import { blockDamage, raiseBarrier } from '../statusEffects/barrier'
import { hasten } from '../statusEffects/haste'
import { steady } from '../statusEffects/determination'
import { revived, revivedHp } from './revive'
import { focusedAmount } from './castingFocus'
import { magicDamageFrom, poweredAmount, rollDamage } from '../attacks/combat'
import type { SeededDice } from '../../core/random'
import { withDamageTaken } from '../hitPoints'
import { dustMisses, lineForHit } from '../../uniqueHeroes/combat/talents/faeStatuses'
import { paidFor, SPELLS, type SpellId } from './spells'
import type { BattleUnit } from '../units'

/**
 * How much a spell would hurt (before the damage roll, after any Barrier) or
 * heal the target. Screens show it as a preview. A Barrier, Haste, Ice Wall or Determination heals and hurts nobody, so it's 0.
 * A hero without the right weapon (a staff for spells, a holy mace for miracles) only
 * gets a share of the hurt or heal (see castingFocus.ts).
 */
export const spellAmount = (caster: BattleUnit, spell: SpellId, target: BattleUnit): number => {
  const info = SPELLS[spell]
  const power = caster[info.power]
  if (info.effect === 'barrier' || info.effect === 'haste' || info.effect === 'wall' || info.effect === 'determination') return 0
  if (info.effect === 'revive') return revivedHp(target)
  if (info.effect === 'heal') return Math.min(focusedAmount(caster, info.school, healFrom(spell, power)), target.maxHp - target.hp)
  return focusedAmount(caster, info.school, magicDamageFrom(power, target))
}

/** How much a healing miracle gives back at this miracle power, before any cap: its base plus its amount per power (see HEAL_AMOUNTS). */
const healFrom = (spell: SpellId, power: number): number => {
  const amounts = HEAL_AMOUNTS[spell] ?? { base: HEAL_BASE, perPower: HEAL_PER_POWER }
  return amounts.base + amounts.perPower * power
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
export const castOn = (caster: BattleUnit, spell: SpellId, target: BattleUnit, dice: SeededDice, power = 1): CastResult => {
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
const applyEffect = (caster: BattleUnit, spell: SpellId, target: BattleUnit, dice: SeededDice, power: number): EffectOutcome => {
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
const healEffect = (caster: BattleUnit, spell: SpellId, target: BattleUnit, opening: string): EffectOutcome => {
  const amount = spellAmount(caster, spell, target)
  return { changed: { ...target, hp: target.hp + amount }, line: `${opening} and heals ${amount}.` }
}

/**
 * Damage is the preview times the cast's power, rolled up or down (see combat.ts), then a Barrier takes some off.
 * A caster covered in Vairess's Fairydust may miss, and her Fae trick can turn a lethal one into a dodge (see
 * uniqueHeroes/combat/talents/faeStatuses.ts).
 */
const damageEffect = (caster: BattleUnit, spell: SpellId, target: BattleUnit, opening: string, dice: SeededDice, power: number): EffectOutcome => {
  if (dustMisses(caster, dice)) return { changed: target, line: `${opening}, but it goes astray in the Fairydust.` }
  const amount = blockDamage(target, rollDamage(poweredAmount(spellAmount(caster, spell, target), power), caster, dice))
  return { changed: withDamageTaken(target, amount), line: lineForHit(target, amount, `${opening} for ${amount}.`) }
}
