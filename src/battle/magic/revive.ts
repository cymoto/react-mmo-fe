/**
 * Revive: a miracle that brings a fallen ally back into the fight.
 *
 * The priest casts it on someone on their side who has fallen (0 HP), lying
 * next to them. That ally gets back up with REVIVE_HP_SHARE of their most HP
 * (at least 1), but has to wait until your next turn to walk or act. If
 * someone else now stands where they fell, there's no room, so it can't be
 * cast. The numbers are in src/config/miracles.ts.
 */
import { REVIVE_HP_SHARE } from '../../config/miracles'
import { unitAt, type Battle } from '../battleState'
import { distance } from '../grid'
import { knowsAndCanPay, SPELLS, type SpellId } from './spells'
import { isStructure } from '../board/structures'
import type { BattleUnit } from '../units'

/** True if the caster knows the spell, can pay for it, and the target is a fallen ally (not a broken cart or door) in range with room to stand up. */
export const canRevive = (battle: Battle, caster: BattleUnit, spell: SpellId, target: BattleUnit): boolean => {
  const info = SPELLS[spell]
  // Someone else standing where the target fell leaves no room for them to get up.
  const roomToStand = !unitAt(battle, target.tile)
  return (
    info.targets === 'fallen' &&
    knowsAndCanPay(caster, spell) &&
    target.side === caster.side &&
    !isStructure(target) &&
    target.hp <= 0 &&
    distance(caster.tile, target.tile) <= info.range &&
    roomToStand
  )
}

/** The HP a fallen unit gets back up with. */
export const revivedHp = (unit: BattleUnit): number => {
  return Math.max(1, Math.floor(unit.maxHp * REVIVE_HP_SHARE))
}

/** The fallen unit back on its feet: some HP, no Barrier, Haste or Determination left, and done for this turn. */
export const revived = (unit: BattleUnit): BattleUnit => {
  return { ...unit, hp: revivedHp(unit), barrierTurns: 0, hasteTurns: 0, determinationTurns: 0, moved: true, acted: true, movedFrom: null }
}
