/**
 * The parry arrow game, shown inside the fight card (FightCard.tsx) once the
 * attacker jumps in at an adventurer holding a sword and shield. Press the
 * arrows in order (arrow keys or WASD, or tap the buttons) before the bar
 * runs out to block the hit.
 *
 * The rules (battle/parry.ts) only check the keys sent. This screen runs the
 * clock: it sends the answer when all the arrows are pressed, on the first
 * wrong one, or when time is up (whatever was pressed so far).
 */
import { useEffect, useRef, useState } from 'react'
import { PARRY_ARROWS, PARRY_SECONDS, type ParryArrow, type PendingParry } from '../../battle/parry'

/** How each arrow looks on screen. */
const ARROW_SYMBOLS: Record<ParryArrow, string> = { up: '▲', down: '▼', left: '◀', right: '▶' }

/** Which keyboard keys count as which arrow. */
const KEY_TO_ARROW: Record<string, ParryArrow> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  w: 'up',
  s: 'down',
  a: 'left',
  d: 'right',
}

export function ParryPrompt({ parry, onAnswer }: { parry: PendingParry; onAnswer: (keys: ParryArrow[]) => void }) {
  const { pressed, press } = useArrowAnswer(parry, onAnswer)
  useArrowKeys(press)
  return (
    <div className="parry" role="group" aria-label="Parry">
      <p className="parry-title">Parry!</p>
      <div className="parry-arrows">
        {parry.arrows.map((arrow, index) => (
          <span key={index} className={index < pressed.length ? 'parry-arrow parry-arrow-done' : 'parry-arrow'}>
            {ARROW_SYMBOLS[arrow]}
          </span>
        ))}
      </div>
      {/* The bar shrinks over PARRY_SECONDS with a CSS animation. */}
      <div className="parry-timer">
        <div style={{ animationDuration: `${PARRY_SECONDS}s` }} />
      </div>
      <div className="parry-buttons">
        {PARRY_ARROWS.map((arrow) => (
          <button key={arrow} type="button" className="small-button" onClick={() => press(arrow)} aria-label={arrow}>
            {ARROW_SYMBOLS[arrow]}
          </button>
        ))}
      </div>
    </div>
  )
}

/**
 * The arrows pressed so far, and a `press` function. Answers once: when all
 * are pressed, on a wrong one, or when the time runs out.
 */
function useArrowAnswer(parry: PendingParry, onAnswer: (keys: ParryArrow[]) => void) {
  const [pressed, setPressed] = useState<ParryArrow[]>([])
  // Refs hold values between renders without causing a re-render. They let
  // the timer see the latest presses, and stop a second answer being sent.
  const pressedRef = useRef<ParryArrow[]>([])
  const answered = useRef(false)

  const answer = (keys: ParryArrow[]) => {
    if (answered.current) return
    answered.current = true
    onAnswer(keys)
  }

  const press = (arrow: ParryArrow) => {
    if (answered.current) return
    const next = [...pressedRef.current, arrow]
    pressedRef.current = next
    setPressed(next)
    const wrong = parry.arrows[next.length - 1] !== arrow
    if (wrong || next.length === parry.arrows.length) answer(next)
  }

  useEffect(() => {
    const timer = setTimeout(() => answer(pressedRef.current), PARRY_SECONDS * 1000)
    // If the prompt goes away first, React runs this cleanup so the timer can't fire late.
    return () => clearTimeout(timer)
    // The empty list means the timer starts once, when the prompt appears.
  }, [])

  return { pressed, press }
}

/** Arrow keys and WASD press arrows. preventDefault stops the arrow keys scrolling the page. */
function useArrowKeys(press: (arrow: ParryArrow) => void): void {
  const pressRef = useRef(press)
  pressRef.current = press
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const arrow = KEY_TO_ARROW[event.key] ?? KEY_TO_ARROW[event.key.toLowerCase()]
      if (!arrow || event.repeat) return
      event.preventDefault()
      pressRef.current(arrow)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
