/**
 * useBattleKeys: plays the battle grid from the keyboard. The listener is on the
 * whole window (see useWindowKeyDown.ts), and every key ends up calling the same
 * controls the mouse uses (hoverTile, clickTile, the popup's cursor), so the keys
 * and the mouse can be mixed freely.
 *
 * - Arrows or WASD: move the end of the gold arrow (picking where to walk), the
 *   popup's cursor, or the target / Fireball's ground cursor / Lightning Bolt's way.
 * - Enter: walk there, pick the highlighted line, or use the move on the picked target.
 *   With nobody picked, it picks the first adventurer who can still move.
 * - Escape: back one step. Tab / Shift+Tab: the next / previous adventurer who can still move.
 *
 * Which key means what is in keyboard/keys.ts, and where the arrows move things is
 * in keyboardTargeting.ts. The keys are ignored while `blocked` (a fight card is up,
 * a parry waits, or the battle is over), and while typing in a text box.
 */
import type { Battle } from '../../../battle/battleState'
import { battleKeyOf, type BattleKey } from '../keyboard/keys'
import { useWindowKeyDown } from '../minigames/useWindowKeyDown'
import { hoverAfterDirection, switchedUnit } from './keyboardTargeting'
import type { BattleControls } from './useBattleControls'

export function useBattleKeys(battle: Battle, controls: BattleControls, blocked: boolean): void {
  useWindowKeyDown((event) => {
    if (blocked || isTypingInABox(event.target)) return
    const key = battleKeyOf(event.key, event.shiftKey)
    // A held-down key repeats: that's handy for sliding a cursor along, but not for Enter, Escape or Tab.
    if (!key || (event.repeat && !isDirection(key))) return
    // preventDefault stops the arrows scrolling the page, Tab jumping between buttons, and Enter
    // also pressing whatever button was clicked last (it would still have the keyboard focus).
    if (pressBattleKey(battle, controls, key)) event.preventDefault()
  })
}

/** True for the arrow keys and WASD. */
function isDirection(key: BattleKey): key is Extract<BattleKey, 'up' | 'down' | 'left' | 'right'> {
  return key === 'up' || key === 'down' || key === 'left' || key === 'right'
}

/** True when the key went to a text box (like the casting card's typing box), where letters are just letters. */
function isTypingInABox(target: EventTarget | null): boolean {
  return target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement
}

/** Does what the key means right now. True when it did something (so the browser shouldn't). */
function pressBattleKey(battle: Battle, controls: BattleControls, key: BattleKey): boolean {
  const { mode } = controls
  if (key === 'back') {
    controls.escape()
    return true
  }
  if (key === 'nextUnit' || key === 'previousUnit') return switchUnit(battle, controls, key === 'nextUnit' ? 1 : -1)
  if (mode.kind === 'acting') return pressInPopup(controls, key)
  if (key === 'confirm') return confirmOnBoard(battle, controls)
  const tile = hoverAfterDirection(battle, mode, controls.selected, controls.reachable, key)
  if (tile) controls.hoverTile(tile)
  return tile !== null
}

/** While the popup is up, the arrows move its cursor and Enter picks the highlighted line. */
function pressInPopup(controls: BattleControls, key: BattleKey): boolean {
  if (key === 'confirm') controls.popup.confirm()
  else if (isDirection(key)) controls.popup.moveCursor(key)
  return true
}

/**
 * Enter on the board: with nobody picked, pick the first adventurer who can still move; while
 * picking where to walk, walk to the end of the arrow; while picking a target, use the move on it.
 */
function confirmOnBoard(battle: Battle, controls: BattleControls): boolean {
  const { mode } = controls
  if (mode.kind === 'idle') return switchUnit(battle, controls, 1)
  if (mode.kind === 'moving') controls.clickTile(mode.path[mode.path.length - 1])
  else if (mode.kind === 'targeting' && mode.hover) controls.clickTile(mode.hover)
  return mode.kind !== 'walking'
}

/**
 * Tab (+1) or Shift+Tab (-1): picks the next (or previous) adventurer who can still move. It works
 * while nobody is picked or while picking where to walk; once someone has walked, they finish first.
 */
function switchUnit(battle: Battle, controls: BattleControls, step: 1 | -1): boolean {
  const { mode } = controls
  if (mode.kind !== 'idle' && mode.kind !== 'moving') return true
  const next = switchedUnit(battle, mode.kind === 'moving' ? mode.unit : null, step)
  if (next) controls.pickUnit(next)
  return true
}
