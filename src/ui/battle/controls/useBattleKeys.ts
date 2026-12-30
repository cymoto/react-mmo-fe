/**
 * useBattleKeys: plays the battle grid from the keyboard. The listener is on the
 * whole window (see ui/shared/keyboard/useWindowKeyDown.ts), and every key ends up calling the same
 * controls the mouse uses (hoverTile, clickTile, the popup's cursor), so the keys
 * and the mouse can be mixed freely.
 *
 * - Arrows or WASD: with nobody picked, move the teal board cursor (boardCursor.ts) a tile;
 *   otherwise move the end of the gold arrow (picking where to walk), the popup's cursor,
 *   or the target / Fireball's ground cursor / Lightning Bolt's way.
 * - Enter or Space: walk there, pick the highlighted line, or use the move on the picked target.
 *   With nobody picked, it works on the cursor's tile: it picks the adventurer there, or shows
 *   the enemy's info; on an empty tile it picks the first adventurer who can still move.
 * - Escape: back one step. Tab / Shift+Tab: the next / previous adventurer who can still move
 *   (the cursor goes to them too).
 * - Space and the arrow keys never scroll the page while the battle is on.
 *
 * Which key means what is in ui/shared/keyboard/keys.ts, and where the arrows move things is
 * in keyboardTargeting.ts. The keys are ignored while `blocked` (a fight card is up,
 * a parry waits, or the battle is over), and while typing in a text box.
 */
import type { Battle } from '../../../battle/battleState'
import { battleKeyOf, isPageScrollKey, type BattleKey } from '../../shared/keyboard/keys'
import { useWindowKeyDown } from '../../shared/keyboard/useWindowKeyDown'
import { confirmsByClick } from './boardCursor'
import { hoverAfterDirection, switchedUnit } from './keyboardTargeting'
import type { BattleControls } from './useBattleControls'

export const useBattleKeys = (battle: Battle, controls: BattleControls, blocked: boolean): void => {
  useWindowKeyDown((event) => {
    if (isTypingInABox(event.target)) return
    // Even while a card is up, Space and the arrows mustn't scroll the page (or press the
    // button clicked last). Once the battle is over they're left alone for the buttons there.
    if (battle.result === 'fighting' && isPageScrollKey(event.key)) event.preventDefault()
    if (blocked) return
    const key = battleKeyOf(event.key, event.shiftKey)
    // A held-down key repeats: that's handy for sliding a cursor along, but not for Enter, Escape or Tab.
    if (!key || (event.repeat && !isDirection(key))) return
    // Any battle key shows the board cursor (the mouse hides it).
    controls.cursor.show()
    // preventDefault stops the arrows scrolling the page, Tab jumping between buttons, and Enter
    // also pressing whatever button was clicked last (it would still have the keyboard focus).
    if (pressBattleKey(battle, controls, key)) event.preventDefault()
  })
}

/** True for the arrow keys and WASD. */
const isDirection = (key: BattleKey): key is Extract<BattleKey, 'up' | 'down' | 'left' | 'right'> => {
  return key === 'up' || key === 'down' || key === 'left' || key === 'right'
}

/** True when the key went to a text box (like the casting card's typing box), where letters are just letters. */
const isTypingInABox = (target: EventTarget | null): boolean => {
  return target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement
}

/** Does what the key means right now. True when it did something (so the browser shouldn't). */
const pressBattleKey = (battle: Battle, controls: BattleControls, key: BattleKey): boolean => {
  const { mode } = controls
  if (key === 'back') {
    controls.escape()
    return true
  }
  if (key === 'nextUnit' || key === 'previousUnit') return switchUnit(battle, controls, key === 'nextUnit' ? 1 : -1)
  if (mode.kind === 'acting') return pressInPopup(controls, key)
  if (key === 'confirm') return confirmOnBoard(battle, controls)
  if (mode.kind === 'idle') {
    controls.cursor.step(key)
    return true
  }
  const tile = hoverAfterDirection(battle, mode, controls.selected, controls.reachable, key)
  if (tile) controls.hoverTile(tile)
  return tile !== null
}

/** While the popup is up, the arrows move its cursor and Enter picks the highlighted line. */
const pressInPopup = (controls: BattleControls, key: BattleKey): boolean => {
  if (key === 'confirm') controls.popup.confirm()
  else if (isDirection(key)) controls.popup.moveCursor(key)
  return true
}

/**
 * Enter (or Space) on the board: with nobody picked, it works on the cursor's tile (confirmOnCursor);
 * while picking where to walk, walk to the end of the arrow; while picking a target, use the move on it.
 */
const confirmOnBoard = (battle: Battle, controls: BattleControls): boolean => {
  const { mode } = controls
  if (mode.kind === 'idle') return confirmOnCursor(battle, controls)
  if (mode.kind === 'moving') controls.clickTile(mode.path[mode.path.length - 1])
  else if (mode.kind === 'targeting' && mode.hover) controls.clickTile(mode.hover)
  return mode.kind !== 'walking'
}

/**
 * Enter (or Space) with nobody picked: on an adventurer who can still move, or an enemy (or cart,
 * or door), it's just like clicking that tile (it picks them, or shows the info). Anywhere else
 * it picks the first adventurer who can still move.
 */
const confirmOnCursor = (battle: Battle, controls: BattleControls): boolean => {
  const tile = controls.cursor.tile
  if (!confirmsByClick(battle, tile)) return switchUnit(battle, controls, 1)
  controls.clickTile(tile)
  return true
}

/**
 * Tab (+1) or Shift+Tab (-1): picks the next (or previous) adventurer who can still move. It works
 * while nobody is picked or while picking where to walk; once someone has walked, they finish first.
 */
const switchUnit = (battle: Battle, controls: BattleControls, step: 1 | -1): boolean => {
  const { mode } = controls
  if (mode.kind !== 'idle' && mode.kind !== 'moving') return true
  const next = switchedUnit(battle, mode.kind === 'moving' ? mode.unit : null, step)
  if (!next) return true
  controls.pickUnit(next)
  // The board cursor goes to them, so it's there once they're done.
  controls.cursor.placeOn(next.tile)
  return true
}
