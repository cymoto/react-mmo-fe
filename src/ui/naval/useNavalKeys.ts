/**
 * useNavalKeys: plays the sea battle from the keyboard, like useBattleKeys.ts does the land grid.
 * The listener is on the whole window (see ui/shared/keyboard/useWindowKeyDown.ts), and which key means what is the
 * land battle's (battleKeyOf in ui/shared/keyboard/keys.ts): arrows or WASD, Enter or Space, Escape, Tab
 * and Shift+Tab. What each one does at sea is in navalKeyControls.ts.
 *
 * Space and the arrow keys never scroll the page while the sea battle is on. The keys are ignored
 * while `blocked` (a fight on deck is showing, with its own keys, or the battle is over), and while
 * typing in a box.
 */
import { battleKeyOf, isPageScrollKey, type BattleKey } from '../shared/keyboard/keys'
import { useWindowKeyDown } from '../shared/keyboard/useWindowKeyDown'
import type { NavalKeyControls } from './navalKeyControls'

export const useNavalKeys = (keys: NavalKeyControls, blocked: boolean): void => {
  useWindowKeyDown((event) => {
    if (blocked || isTypingInABox(event.target)) return
    if (isPageScrollKey(event.key)) event.preventDefault()
    const key = battleKeyOf(event.key, event.shiftKey)
    // A held-down key repeats: handy for sliding the cursor along, but not for Enter, Escape or Tab.
    if (!key || (event.repeat && !isDirection(key))) return
    // preventDefault stops Tab jumping between buttons, and Enter also pressing the button clicked last.
    event.preventDefault()
    pressKey(keys, key)
  })
}

/** Does what the key means right now. */
const pressKey = (keys: NavalKeyControls, key: BattleKey): void => {
  if (key === 'back') keys.back()
  else if (key === 'confirm') keys.confirm()
  else if (key === 'nextUnit' || key === 'previousUnit') keys.switchShip(key === 'nextUnit' ? 1 : -1)
  else keys.move(key)
}

/** True for the arrow keys and WASD. */
const isDirection = (key: BattleKey): boolean => {
  return key === 'up' || key === 'down' || key === 'left' || key === 'right'
}

/** True when the key went to a text box, where letters are just letters. */
const isTypingInABox = (target: EventTarget | null): boolean => {
  return target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement
}
