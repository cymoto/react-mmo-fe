/**
 * The parry arrow game: pops up over the adventurer being attacked when
 * they hold a sword and shield. Press the arrows in order (arrow keys or
 * WASD, or tap the buttons) before the bar runs out to block the hit.
 *
 * The rules (battle/parry.ts) only check the keys sent. This screen runs the
 * clock: it sends the answer when all the arrows are pressed, on the first
 * wrong one, or when time is up (whatever was pressed so far).
 */
import { useEffect, useRef, useState } from 'react'
import type { Battle } from '../../game/battle/battleState'
import { findUnit } from '../../game/battle/battleState'
import { PARRY_ARROWS, PARRY_SECONDS, type ParryArrow, type PendingParry } from '../../game/battle/parry'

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

/** The prompt holds 4 tiles' width of space on the board. */
const PROMPT_TILES_WIDE = 4

export function ParryPrompt({ battle, parry, onAnswer }: { battle: Battle; parry: PendingParry; onAnswer: (keys: ParryArrow[]) => void }) {
  const { pressed, press } = useArrowAnswer(parry, onAnswer)
  useArrowKeys(press)
  const target = findUnit(battle, parry.targetId)!
  const attacker = findUnit(battle, parry.attackerId)!
  return (
    <div className="parry" style={promptPlace(battle, target.tile)} role="dialog" aria-label={`Parry ${attacker.name}`}>
      <p className="parry-title">Parry {attacker.name}!</p>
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

/**
 * Where the prompt sits on the board: the row above the adventurer (or the
 * row below, if they're on the top row), centered on them but kept inside the board.
 */
function promptPlace(battle: Battle, tile: { x: number; y: number }) {
  const { cols, rows } = battle.map
  const wide = Math.min(PROMPT_TILES_WIDE, cols)
  const left = Math.min(Math.max(tile.x + 0.5 - wide / 2, 0), cols - wide)
  const row = tile.y >= 2 ? tile.y - 2 : tile.y + 1
  return { left: `${(left * 100) / cols}%`, top: `${(row * 100) / rows}%`, width: `${(wide * 100) / cols}%` }
}
