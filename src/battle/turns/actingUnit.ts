/**
 * Who may act on your turn: an adventurer (or troop) who is standing and
 * hasn't acted yet, while the battle is on. And how a unit looks once it has acted.
 */
import { findUnit, isPausedOrOver, type Battle } from '../battleState'
import { isStructure } from '../board/structures'
import type { BattleUnit } from '../units'

/** The adventurer (or troop), if the battle is still on (not paused on a parry) and they're standing and haven't acted this turn. A cart or door never acts. */
export const readyAdventurer = (battle: Battle, unitId: string): BattleUnit | undefined => {
  const unit = findUnit(battle, unitId)
  if (isPausedOrOver(battle) || !unit || !isPlayerControlled(unit) || unit.hp <= 0 || unit.acted) return undefined
  return unit
}

/** True for the units the player moves: adventurers and troops on your side, never a cart or door. */
const isPlayerControlled = (unit: BattleUnit): boolean => {
  return unit.side === 'party' && !isStructure(unit)
}

/** The adventurer after acting: greyed out, and the move can't be taken back any more. */
export const done = (unit: BattleUnit): BattleUnit => {
  return { ...unit, moved: true, acted: true, movedFrom: null }
}
