/**
 * The parry arrow game, shown inside the fight card (FightCard.tsx) when an
 * enemy attacks an adventurer holding a lance and shield. It's a row of
 * quick-time beats, one per arrow: the attacker swings, ONE arrow shows, and
 * you press it (arrow keys or WASD, or tap the buttons) before its bar runs
 * out. Then the attacker swings again and the next arrow shows.
 *
 * This file only draws it. The clocks are run by useParryBeats.ts, and the
 * plain logic (which arrow shows, when the answer is done) is in parryBeats.ts.
 * The rules (battle/parry.ts) only check the keys sent.
 */
import { PARRY_ARROWS, type ParryArrow } from '../../../../battle/attacks/parry'
import { slotLooks, type ParryBeat } from './parryBeats'
import { ARROW_SYMBOLS, arrowForKey } from './parryKeys'
import { TimeBar } from '../TimeBar'
import { useWindowKeyDown } from '../../../shared/keyboard/useWindowKeyDown'

/** What the prompt draws: the arrows, where the game is, how long an arrow's bar lasts, and what a press does. */
interface ParryPromptProps {
  arrows: ParryArrow[]
  beat: ParryBeat
  windowMs: number
  onPress: (arrow: ParryArrow) => void
}

export const ParryPrompt = ({ arrows, beat, windowMs, onPress }: ParryPromptProps) => {
  useArrowKeys(onPress)
  return (
    <div className="parry" role="group" aria-label="Parry">
      <p className="parry-title">Parry!</p>
      <ArrowSlots arrows={arrows} beat={beat} />
      {/* The bar shrinks over one arrow's window. A fresh bar for each arrow starts it over. */}
      <TimeBar className="parry-timer" duration={`${windowMs}ms`} running={beat.showing} restartKey={beat.pressed.length} />
      <ArrowButtons onPress={onPress} />
    </div>
  )
}

/** The row of arrows to press. Only the pressed arrows and the current one are shown; the rest are a dot until their beat. */
const ArrowSlots = ({ arrows, beat }: { arrows: ParryArrow[]; beat: ParryBeat }) => {
  const looks = slotLooks(arrows, beat)
  return (
    <div className="parry-arrows">
      {arrows.map((arrow, index) => (
        <span key={index} className={`parry-arrow parry-arrow-${looks[index]}`}>
          {looks[index] === 'hidden' ? '•' : ARROW_SYMBOLS[arrow]}
        </span>
      ))}
    </div>
  )
}

/** One button per arrow, for tapping instead of using the keyboard. */
const ArrowButtons = ({ onPress }: { onPress: (arrow: ParryArrow) => void }) => {
  return (
    <div className="parry-buttons">
      {PARRY_ARROWS.map((arrow) => (
        <button key={arrow} type="button" className="small-button" onClick={() => onPress(arrow)} aria-label={arrow}>
          {ARROW_SYMBOLS[arrow]}
        </button>
      ))}
    </div>
  )
}

/** Arrow keys and WASD press arrows. preventDefault stops the arrow keys scrolling the page. */
const useArrowKeys = (press: (arrow: ParryArrow) => void): void => {
  useWindowKeyDown((event) => {
    const arrow = arrowForKey(event.key)
    // event.repeat is true for the extra presses a held-down key makes; only the first one counts.
    if (!arrow || event.repeat) return
    event.preventDefault()
    press(arrow)
  })
}
