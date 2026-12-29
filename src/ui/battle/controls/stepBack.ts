/**
 * Going back a step on the battle grid (Back, Escape or right-click): which mode
 * that goes to, and whose walk the rules should take back. useBattleControls.ts
 * carries it out (see backStepper in commandCarriers.ts).
 */
import type { BattleUnit } from '../../../battle/units'
import { idle, isMenuOpen, type Mode } from './battleModes'

/** What going back a step does: the mode to go to, and (from the menu) whose walk to take back. */
export interface StepBack {
  next: Mode
  cancelMoveOf?: string
}

/**
 * Going back one step (Back, Esc or right-click): from picking a target to the menu; from the menu
 * to before the walk (the rules undo it); from moving to nobody picked. Null when there's nothing to undo.
 */
export const stepBack = (mode: Mode): StepBack | null => {
  if (mode.kind === 'targeting') return { next: { kind: 'acting', unit: mode.unit } }
  if (mode.kind === 'acting') return { next: idle(), cancelMoveOf: mode.unit }
  if (mode.kind === 'moving') return { next: idle() }
  return null
}

/**
 * Escape: takes the adventurer all the way back to where they started their walk, still
 * picked so another square can be chosen (the rules undo the walk). While moving it lets go.
 * Null when there's nothing to undo.
 */
export const backToStart = (mode: Mode, unit: BattleUnit | undefined): StepBack | null => {
  if (isMenuOpen(mode) && unit) {
    const start = unit.movedFrom ?? unit.tile
    return { next: { kind: 'moving', unit: unit.id, path: [start] }, cancelMoveOf: unit.id }
  }
  if (mode.kind === 'moving') return { next: idle() }
  return null
}

/**
 * Escape, one step at a time: from picking a target back to the popup; from the popup the walk is
 * undone and the adventurer stays picked on the tile they started from (backToStart); while picking
 * where to walk it lets go. Null when there's nothing to undo. (Closing an open submenu comes first,
 * in useActionPopup.ts.)
 */
export const escapeStep = (mode: Mode, unit: BattleUnit | undefined): StepBack | null => {
  if (mode.kind === 'targeting') return { next: { kind: 'acting', unit: mode.unit } }
  return backToStart(mode, unit)
}
