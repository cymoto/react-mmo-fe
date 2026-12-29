/**
 * The casting game's two steps, drawn under the fighters on the casting card
 * (CastCard.tsx): typing the incantation, then stopping the circle timer.
 * useCastingGame.ts runs the game; these only draw it and pass on what the
 * player does. Their look is in castCard.css.
 */
import { useRef } from 'react'
import { FIZZLE_MISS, PERFECT_MISS, TYPING_LIMIT_SECONDS } from '../../../../config/castingGame'
import { arcPath, pointOnCircle } from './castTimer'
import { wordLetters } from './castTyping'
import { TimeBar } from '../TimeBar'
import type { CastingGame } from './useCastingGame'
import { useSpaceKey } from '../useSpaceKey'

/** The circle's size in the SVG's own units (its viewBox runs from -50 to 50). */
const RING_RADIUS = 40

/** Under the fighters: the typing, then the circle timer. Nothing once the result shows (it's over the caster). */
export const CastingSteps = ({ words, game }: { words: string[]; game: CastingGame }) => {
  if (game.phase.kind === 'typing') return <TypingStep words={words} game={game} />
  if (game.phase.kind === 'timer') return <TimerStep game={game} />
  return null
}

/** The words, lit up letter by letter as they're typed, a box that takes the typing, and a bar for the time left. */
const TypingStep = ({ words, game }: { words: string[]; game: CastingGame }) => {
  // A ref is a box React fills with the real input element once it's drawn, so it can be focused.
  const input = useRef<HTMLInputElement>(null)
  return (
    // A click anywhere here puts the typing back in the box, in case it lost focus.
    <div className="cast-game" role="group" aria-label="Type the incantation" onClick={() => input.current?.focus()}>
      <p className="cast-step-title">Speak the words!</p>
      <IncantationWords words={words} typed={game.typing.typed} />
      {/* The box always shows empty: each change hands its new letters to the game, which keeps count. */}
      <input
        ref={input}
        className="cast-input"
        value=""
        onChange={(event) => game.type(event.target.value)}
        autoFocus
        autoComplete="off"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        placeholder="type here"
        aria-label="Type the words"
      />
      {/* The bar shrinks over TYPING_LIMIT_SECONDS. */}
      <TimeBar className="cast-time-bar" duration={`${TYPING_LIMIT_SECONDS}s`} />
    </div>
  )
}

/** The incantation, one span per letter, each marked typed, next or waiting (castCard.css colours them). */
const IncantationWords = ({ words, typed }: { words: string[]; typed: number }) => {
  return (
    <p className="cast-words">
      {wordLetters(words, typed).map((letters, wordIndex) => (
        <span key={wordIndex} className="cast-word">
          {letters.map((each, letterIndex) => (
            <span key={letterIndex} className={`cast-letter cast-letter-${each.state}`}>
              {each.letter}
            </span>
          ))}
        </span>
      ))}
    </p>
  )
}

/** The circle timer: Space, a click or a tap stops the hand. */
const TimerStep = ({ game }: { game: CastingGame }) => {
  useSpaceKey(game.stop)
  return (
    <div className="cast-game" role="group" aria-label="Stop the hand on the mark">
      <p className="cast-step-title">Stop it on the mark! (Space or tap)</p>
      <button type="button" className="cast-timer" onClick={game.stop} aria-label="Stop the hand">
        <TimerDial zone={game.zone} hand={game.hand} />
      </button>
    </div>
  )
}

/** The circle itself: the zone (its bright middle is perfect), and the hand sweeping round. Places are turns of the circle (see castTimer.ts). */
const TimerDial = ({ zone, hand }: { zone: number; hand: number }) => {
  const tip = pointOnCircle(hand, RING_RADIUS)
  return (
    <svg viewBox="-50 -50 100 100" aria-hidden="true">
      <circle className="cast-ring" r={RING_RADIUS} />
      <path className="cast-zone" d={arcPath(zone - FIZZLE_MISS, zone + FIZZLE_MISS, RING_RADIUS)} />
      <path className="cast-zone-perfect" d={arcPath(zone - PERFECT_MISS, zone + PERFECT_MISS, RING_RADIUS)} />
      <line className="cast-hand" x1={0} y1={0} x2={tip.x} y2={tip.y} />
    </svg>
  )
}
