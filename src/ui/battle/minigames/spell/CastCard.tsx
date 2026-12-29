/**
 * The casting card: pops up over the board when an adventurer casts a spell
 * (not a miracle), before anything reaches the rules. Like every fight card,
 * the caster stands on the left and the target(s) on the right (nobody, when
 * the caster casts on themselves), over the ground the spell is cast at.
 *
 * Under them the casting game plays (useCastingGame.ts runs it, CastingSteps.tsx draws it):
 * 1. Type the four words of the incantation. A wrong letter fizzles the spell.
 * 2. Stop the hand on the circle's teal zone (Space, a click or a tap).
 * Then the card shows the cast's power ("Power ×1.18") or "Fizzled!" with a
 * puff of smoke, and sends the cast to the rules. A spell that works then
 * plays its own fight card, as before.
 *
 * Its look is in castCard.css.
 */
import { useState } from 'react'
import type { Battle } from '../../../../battle/battleState'
import { incantationFor } from '../../../../battle/minigames/incantation'
import { castJudgementOf, castResultText, castStage, castTitle, type PendingCast } from './castCard'
import { CastingSteps } from './CastingSteps'
import { Fighter, FightStage } from '../../fightCard/FightStage'
import type { BattleControls } from '../../controls/useBattleControls'
import { useCastingGame } from './useCastingGame'
import './castCard.css'

export const CastCard = ({ battle, cast, controls }: { battle: Battle; cast: PendingCast; controls: BattleControls }) => {
  // The words are worked out once, when the card appears (the rules work out the same ones from the same battle).
  const [words] = useState(() => incantationFor(battle, cast.unit, cast.spell))
  const game = useCastingGame(words, controls.finishCast)
  const { caster, targets, terrain } = castStage(battle, cast)
  if (!caster) return null
  const result = castJudgementOf(game.phase)
  return (
    <FightStage
      battle={battle}
      actor={caster}
      attackRow="idle"
      title={castTitle(caster, cast.spell)}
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
      {/* The puff of smoke over the card when the spell fizzles (castCard.css). */}
      {result?.fizzled && <div className="cast-fizzle" aria-hidden="true" />}
    </FightStage>
  )
}
