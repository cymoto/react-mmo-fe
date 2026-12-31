/**
 * The words for Penelope's Bodyguard in a unit's info popup (see battle/descriptions/statusLines.ts):
 * a small chain mark on both of them, her "Guarding" and the ally's "Guarded". The chain on the board
 * shows which ally it is (see src/ui/battle/board/GuardChains.tsx).
 *
 * Only types are imported here, so the info text can use it without a loop of imports.
 */
import type { InfoLine } from '../../battle/descriptions/unitInfo'
import type { BattleUnit } from '../../battle/units'

/** The small chain mark shown on both of them (in their info, and on the board, see ChainMark.tsx). */
export const CHAIN_MARK = '⛓'

/** The info lines for the guard link on this unit: one for her, one for the ally, none for anyone else. */
export const guardStatusLines = (unit: BattleUnit): InfoLine[] => {
  if (unit.guarding !== undefined) return [{ label: `${CHAIN_MARK} Guarding`, value: 'takes every hit meant for the chained ally, until your next turn' }]
  if (unit.guardedBy !== undefined) return [{ label: `${CHAIN_MARK} Guarded`, value: 'the chained ally takes every hit meant for them, until your next turn' }]
  return []
}
