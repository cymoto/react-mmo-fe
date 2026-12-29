/**
 * The strike card: pops up over the board when an adventurer makes a normal
 * attack with a melee weapon (a sword, axe, mace, dagger, the lance...),
 * before anything reaches the rules. Like every fight card, the attacker
 * stands on the left and the target on the right, over the target's ground.
 *
 * Under them is a bar: green in the middle, yellow either side, red at the
 * ends. A marker wanders along it (useStrikeGame.ts runs it, and
 * strikeSlider.ts says where it goes); A / D or the left / right arrows push it
 * along on top of that (see keyPush/), and Space, Enter, a click or a tap stops it, once. Green hits hardest, yellow middling, red only weakly (the numbers are
 * in src/config/strikeGame.ts). A tough, strong attacker's marker is calmer,
 * and the Determination miracle calms it more. The card then says "Great hit!",
 * "Solid hit" or "Weak hit..." and sends the attack to the rules, whose own
 * fight card plays the swing (with the usual dodge roll).
 *
 * Its look is in strikeCard.css.
 */
import type { CSSProperties } from 'react'
import { findUnit, type Battle } from '../../../../battle/battleState'
import { terrainAt } from '../../../../battle/scenes/scenes'
import type { BattleUnit } from '../../../../battle/units'
import { Fighter, FightStage } from '../../fightCard/FightStage'
import { strikeJudgementOf, strikeResultText, strikeTitle, type PendingStrike } from './strikeCard'
import { barGradient, markerPlacement } from './strikeBar'
import { TimeBar } from '../TimeBar'
import type { BattleControls } from '../../controls/useBattleControls'
import { useSpaceKey } from '../useSpaceKey'
import { useStrikeGame, type StrikeGame } from './useStrikeGame'
import './strikeCard.css'

export const StrikeCard = ({ battle, pending, controls }: { battle: Battle; pending: PendingStrike; controls: BattleControls }) => {
  const attacker = findUnit(battle, pending.unit)
  const target = findUnit(battle, pending.target)
  if (!attacker || !target) return null
  return <StrikeStage battle={battle} attacker={attacker} target={target} controls={controls} />
}

/** The card once both fighters are known. (Hooks must run on every draw, so they live here, after the check above.) */
const StrikeStage = ({ battle, attacker, target, controls }: { battle: Battle; attacker: BattleUnit; target: BattleUnit; controls: BattleControls }) => {
  const game = useStrikeGame(attacker, controls.finishStrike)
  // A / D steer the marker here, so only Space or Enter (or a click or tap) stops it.
  useSpaceKey(game.stop, { wasdFires: false })
  const result = strikeJudgementOf(game.phase)
  return (
    <FightStage
      battle={battle}
      actor={attacker}
      attackRow="idle"
      title={strikeTitle(attacker, target)}
      terrain={terrainAt(battle.map, target.tile)}
      controls={controls}
      // The attacker waits, weapon ready; the attack's own card plays the swing afterward.
      stayPut
      onPress={game.stop}
      below={<StrikeBar game={game} />}
    >
      <Fighter battle={battle} unit={target} role="defender" controls={controls} label={result ? strikeResultText(result) : undefined} />
    </FightStage>
  )
}

/** Under the fighters: what to do, the coloured bar with its marker, and a bar for the time left. */
const StrikeBar = ({ game }: { game: StrikeGame }) => {
  const swinging = game.phase.kind === 'swinging'
  // The zones come from the attacker's weapon: a great hammer's green and yellow are narrower.
  const barStyle: CSSProperties = { backgroundImage: barGradient(game.zones) }
  return (
    <div className="strike-game">
      <p className="strike-step-title">{swinging ? 'Stop the marker in the green!' : 'Swing!'}</p>
      {swinging && <p className="strike-keys-hint">A/D or ←/→ to steer, Space, Enter or click to strike</p>}
      <div className="strike-bar" style={barStyle} aria-hidden="true">
        <div className={swinging ? 'strike-marker' : 'strike-marker strike-marker-stopped'} style={{ left: markerPlacement(game.marker) }} />
      </div>
      {swinging && <TimeBar className="strike-time-bar" duration={`${game.limitMs}ms`} />}
    </div>
  )
}
