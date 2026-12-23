/**
 * The parry arrow game, shown inside the fight card (FightCard.tsx) when an
 * enemy attacks an adventurer holding a lance and shield. It's a row of
 * quick-time beats, one per arrow: the attacker swings, ONE arrow shows, and
 * you press it (arrow keys or WASD, or tap the buttons) before its bar runs
 * out. Then the attacker swings again and the next arrow shows.
 *
 * The plain logic (which arrow shows, when the answer is done) is in
 * parryBeats.ts. The rules (battle/parry.ts) only check the keys sent: this
 * screen runs the clocks and sends them when every arrow is pressed, on the
 * first wrong one, or when an arrow's time runs out (whatever was pressed so far).
 */
import { useEffect, useRef, useState } from 'react'
import { PARRY_ARROWS, type ParryArrow } from '../../battle/parry'
import { useFightTime } from '../settings'
import { arrowWindowMs, finishedAnswer, firstBeat, pressArrow, showArrow, slotLooks, type ParryBeat } from './parryBeats'
import { ARROW_SYMBOLS, arrowForKey } from './parryKeys'

/** What the prompt draws: the arrows, where the game is, how long an arrow's bar lasts, and what a press does. */
interface ParryPromptProps {
  arrows: ParryArrow[]
  beat: ParryBeat
  windowMs: number
  onPress: (arrow: ParryArrow) => void
}

export function ParryPrompt({ arrows, beat, windowMs, onPress }: ParryPromptProps) {
  useArrowKeys(onPress)
  const looks = slotLooks(arrows, beat)
  return (
    <div className="parry" role="group" aria-label="Parry">
      <p className="parry-title">Parry!</p>
      <div className="parry-arrows">
        {arrows.map((arrow, index) => (
          <span key={index} className={`parry-arrow parry-arrow-${looks[index]}`}>
            {/* Only the pressed arrows and the current one are shown; the rest are a dot until their beat. */}
            {looks[index] === 'hidden' ? '•' : ARROW_SYMBOLS[arrow]}
          </span>
        ))}
      </div>
      {/* The bar shrinks over one arrow's window with a CSS animation. The key makes React
          draw a fresh bar for each arrow, so its animation starts over. */}
      <div className="parry-timer">
        {beat.showing && <div key={beat.pressed.length} style={{ animationDuration: `${windowMs}ms` }} />}
      </div>
      <div className="parry-buttons">
        {PARRY_ARROWS.map((arrow) => (
          <button key={arrow} type="button" className="small-button" onClick={() => onPress(arrow)} aria-label={arrow}>
            {ARROW_SYMBOLS[arrow]}
          </button>
        ))}
      </div>
    </div>
  )
}

/**
 * Runs the beats: waits `windupMs` (the attacker's swing) before each arrow
 * shows, then gives it its window. Answers once: when every arrow is pressed,
 * on a wrong one, or when an arrow's window closes. Returns where the game is,
 * a `press` function, and the window's length (for the bar).
 */
export function useParryBeats(arrows: ParryArrow[], onAnswer: (keys: ParryArrow[]) => void, windupMs: number) {
  const windowMs = arrowWindowMs(useFightTime())
  const [beat, setBeat] = useState(firstBeat)
  // Refs hold values between renders without causing a re-render. They let the
  // timers see the newest beat, and stop a second answer being sent.
  const beatRef = useRef(beat)
  const answered = useRef(false)

  const moveTo = (next: ParryBeat) => {
    beatRef.current = next
    setBeat(next)
  }

  const answer = (keys: ParryArrow[]) => {
    if (answered.current) return
    answered.current = true
    onAnswer(keys)
  }

  const press = (arrow: ParryArrow) => {
    if (answered.current) return
    const next = pressArrow(beatRef.current, arrow)
    // A press during the wind-up changes nothing, so it's ignored.
    if (next === beatRef.current) return
    moveTo(next)
    const keys = finishedAnswer(arrows, next)
    if (keys) answer(keys)
  }

  // Each time the beat changes, start the one timer that beat needs: the wind-up
  // (then the arrow shows), or the arrow's window (then time's up, and the
  // presses so far are sent, which are too few to block the hit).
  useEffect(() => {
    if (answered.current) return
    const timer = beat.showing
      ? setTimeout(() => answer(beatRef.current.pressed), windowMs)
      : setTimeout(() => moveTo(showArrow(beatRef.current)), windupMs)
    // If the beat changes or the card closes first, React runs this cleanup so the old timer can't fire late.
    return () => clearTimeout(timer)
    // Only a new beat restarts the timer (the lengths don't change mid-game).
  }, [beat])

  return { beat, press, windowMs }
}

/** Arrow keys and WASD press arrows. preventDefault stops the arrow keys scrolling the page. */
function useArrowKeys(press: (arrow: ParryArrow) => void): void {
  // The listener is added once, so it reads the newest press function through a ref.
  const pressRef = useRef(press)
  pressRef.current = press
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const arrow = arrowForKey(event.key)
      // event.repeat is true for the extra presses a held-down key makes; only the first one counts.
      if (!arrow || event.repeat) return
      event.preventDefault()
      pressRef.current(arrow)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
