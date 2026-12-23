/**
 * The aiming card: pops up over the board when an adventurer makes a normal
 * attack with a ranged weapon (a bow, crossbow, musket, throwing knives or a
 * mortar), before anything reaches the rules. Like every fight card, the
 * shooter stands on the left and the target on the right, over the target's ground.
 *
 * A crosshair drifts around over the target (useAimingGame.ts runs it, and
 * crosshair.ts says where it goes). The faint dashed ring on the target is
 * where a shot hits; its small middle is a bullseye. Space, a click or a tap
 * fires, once. The card then says "On target!", "Bullseye!" or "Missed!" and
 * sends the attack to the rules. A hit then plays its own fight card (with
 * the arrow or bullet, and the usual dodge roll), as before.
 *
 * Its look is in aimCard.css.
 */
import type { CSSProperties } from 'react'
import { findUnit, type Battle } from '../../battle/battleState'
import { terrainAt } from '../../battle/scenes'
import type { BattleUnit } from '../../battle/units'
import { BULLSEYE_RADIUS, HIT_RADIUS } from '../../config/aimingGame'
import { aimResultText, type PendingShot } from './aimCard'
import { crosshairPlacement, isOverTarget, type AimPoint } from './crosshair'
import { Fighter, FightStage } from './FightCard'
import type { BattleControls } from './useBattleControls'
import { useAimingGame, type AimingGame } from './useAimingGame'
import { useSpaceKey } from './useSpaceKey'
import './aimCard.css'

export function AimCard({ battle, shot, controls }: { battle: Battle; shot: PendingShot; controls: BattleControls }) {
  const shooter = findUnit(battle, shot.unit)
  const target = findUnit(battle, shot.target)
  if (!shooter || !target) return null
  return <AimingStage battle={battle} shooter={shooter} target={target} controls={controls} />
}

/** The card once both fighters are known. (Hooks must run on every draw, so they live here, after the check above.) */
function AimingStage({ battle, shooter, target, controls }: { battle: Battle; shooter: BattleUnit; target: BattleUnit; controls: BattleControls }) {
  const game = useAimingGame(shooter, controls.finishShot)
  useSpaceKey(game.fire)
  const result = game.phase.kind === 'result' ? game.phase.judgement : null
  return (
    <FightStage
      battle={battle}
      actor={shooter}
      attackRow="idle"
      title={`${shooter.name} takes aim at ${target.name}`}
      terrain={terrainAt(battle.map, target.tile)}
      controls={controls}
      // The shooter stands still while aiming; the attack's own card plays the shot afterward.
      stayPut
      onPress={game.fire}
      below={result ? null : <AimHint game={game} />}
    >
      <Fighter
        battle={battle}
        unit={target}
        role="defender"
        controls={controls}
        label={result ? aimResultText(result) : undefined}
        overlay={<AimOverlay point={game.crosshair} />}
      />
    </FightStage>
  )
}

/** Under the fighters while aiming: what to do, and a bar for the time left. */
function AimHint({ game }: { game: AimingGame }) {
  return (
    <div className="aim-game">
      <p className="aim-step-title">Fire when the crosshair is on target! (Space or tap)</p>
      {/* The bar shrinks over the time limit with a CSS animation. */}
      <div className="aim-time-bar">
        <div style={{ animationDuration: `${game.limitMs}ms` }} />
      </div>
    </div>
  )
}

/** Over the target: the dashed ring where a shot hits (with its bullseye), and the crosshair, lit teal while it's on target. */
function AimOverlay({ point }: { point: AimPoint }) {
  // Sizes are shares of the target's width: the ring's diameter is twice its radius.
  const ringSize = { width: `${HIT_RADIUS * 200}%` } as CSSProperties
  const bullseyeSize = { width: `${BULLSEYE_RADIUS * 200}%` } as CSSProperties
  return (
    <div className="aim-overlay" aria-hidden="true">
      <div className="aim-zone" style={ringSize} />
      <div className="aim-bullseye" style={bullseyeSize} />
      <svg className={isOverTarget(point) ? 'aim-crosshair aim-crosshair-on' : 'aim-crosshair'} style={crosshairPlacement(point)} viewBox="-10 -10 20 20">
        <circle r={6} />
        <line x1={-10} y1={0} x2={-3} y2={0} />
        <line x1={3} y1={0} x2={10} y2={0} />
        <line x1={0} y1={-10} x2={0} y2={-3} />
        <line x1={0} y1={3} x2={0} y2={10} />
        <circle className="aim-crosshair-dot" r={1} />
      </svg>
    </div>
  )
}
