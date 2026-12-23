/**
 * The casting card: pops up over the board when an adventurer casts a spell
 * (not a miracle), before anything reaches the rules. Like every fight card,
 * the caster stands on the left and the target(s) on the right (nobody, when
 * the caster casts on themselves), over the ground the spell is cast at.
 *
 * Under them the casting game plays (useCastingGame.ts runs it):
 * 1. Type the four words of the incantation. A wrong letter fizzles the spell.
 * 2. Stop the hand on the circle's teal zone (Space, a click or a tap).
 * Then the card shows the cast's power ("Power ×1.18") or "Fizzled!" with a
 * puff of smoke, and sends the cast to the rules. A spell that works then
 * plays its own fight card, as before.
 *
 * Its look is in castCard.css.
 */
import { useEffect, useRef, useState } from 'react'
import type { Battle } from '../../battle/battleState'
import { incantationFor } from '../../battle/incantation'
import { SPELLS } from '../../battle/spells'
import { FIZZLE_MISS, PERFECT_MISS, TYPING_LIMIT_SECONDS } from '../../config/castingGame'
import { castResultText, castStage, type PendingCast } from './castCard'
import { arcPath, pointOnCircle } from './castTimer'
import { wordLetters } from './castTyping'
import { FightStage, Fighter } from './FightCard'
import type { BattleControls } from './useBattleControls'
import { useCastingGame, type CastingGame } from './useCastingGame'
import './castCard.css'

/** The circle's size in the SVG's own units (its viewBox runs from -50 to 50). */
const RING_RADIUS = 40

export function CastCard({ battle, cast, controls }: { battle: Battle; cast: PendingCast; controls: BattleControls }) {
  // The words are worked out once, when the card appears (the rules work out the same ones from the same battle).
  const [words] = useState(() => incantationFor(battle, cast.unit, cast.spell))
  const game = useCastingGame(words, controls.finishCast)
  const { caster, targets, terrain } = castStage(battle, cast)
  if (!caster) return null
  const result = game.phase.kind === 'result' ? game.phase.judgement : null
  return (
    <FightStage
      battle={battle}
      actor={caster}
      attackRow="idle"
      title={`${caster.name} casts ${SPELLS[cast.spell].name}`}
      terrain={terrain}
      controls={controls}
      actorLabel={result ? castResultText(result) : undefined}
      // The caster stands still while casting; the spell's own card plays the cast afterward.
      stayPut
      below={<CastingSteps words={words} game={game} />}
    >
      {targets.map((unit) => (
        <Fighter key={unit.id} battle={battle} unit={unit} role="defender" controls={controls} />
      ))}
      {result?.fizzled && <div className="cast-fizzle" aria-hidden="true" />}
    </FightStage>
  )
}

/** Under the fighters: the typing, then the circle timer. Nothing once the result shows (it's over the caster). */
function CastingSteps({ words, game }: { words: string[]; game: CastingGame }) {
  if (game.phase.kind === 'typing') return <TypingStep words={words} game={game} />
  if (game.phase.kind === 'timer') return <TimerStep game={game} />
  return null
}

/** The words, lit up letter by letter as they're typed, a box that takes the typing, and a bar for the time left. */
function TypingStep({ words, game }: { words: string[]; game: CastingGame }) {
  const input = useRef<HTMLInputElement>(null)
  return (
    // A click anywhere here puts the typing back in the box, in case it lost focus.
    <div className="cast-game" role="group" aria-label="Type the incantation" onClick={() => input.current?.focus()}>
      <p className="cast-step-title">Speak the words!</p>
      <p className="cast-words">
        {wordLetters(words, game.typing.typed).map((letters, wordIndex) => (
          <span key={wordIndex} className="cast-word">
            {letters.map((each, letterIndex) => (
              <span key={letterIndex} className={`cast-letter cast-letter-${each.state}`}>
                {each.letter}
              </span>
            ))}
          </span>
        ))}
      </p>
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
      {/* The bar shrinks over TYPING_LIMIT_SECONDS with a CSS animation. */}
      <div className="cast-time-bar">
        <div style={{ animationDuration: `${TYPING_LIMIT_SECONDS}s` }} />
      </div>
    </div>
  )
}

/** The circle: the zone (its bright middle is perfect), and the hand sweeping round. Space, a click or a tap stops it. */
function TimerStep({ game }: { game: CastingGame }) {
  useSpaceStops(game.stop)
  const tip = pointOnCircle(game.hand, RING_RADIUS)
  return (
    <div className="cast-game" role="group" aria-label="Stop the hand on the mark">
      <p className="cast-step-title">Stop it on the mark! (Space or tap)</p>
      <button type="button" className="cast-timer" onClick={game.stop} aria-label="Stop the hand">
        <svg viewBox="-50 -50 100 100" aria-hidden="true">
          <circle className="cast-ring" r={RING_RADIUS} />
          <path className="cast-zone" d={arcPath(game.zone - FIZZLE_MISS, game.zone + FIZZLE_MISS, RING_RADIUS)} />
          <path className="cast-zone-perfect" d={arcPath(game.zone - PERFECT_MISS, game.zone + PERFECT_MISS, RING_RADIUS)} />
          <line className="cast-hand" x1={0} y1={0} x2={tip.x} y2={tip.y} />
        </svg>
      </button>
    </div>
  )
}

/** Space stops the hand. preventDefault stops it scrolling the page or pressing a button that has focus. */
function useSpaceStops(stop: () => void): void {
  // The listener is added once, so it calls the newest stop function through a ref.
  const stopRef = useRef(stop)
  stopRef.current = stop
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== ' ' || event.repeat) return
      event.preventDefault()
      stopRef.current()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
