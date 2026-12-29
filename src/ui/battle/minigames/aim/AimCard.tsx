/**
 * The aiming card: pops up over the board when an adventurer makes a normal
 * attack with a ranged weapon (a bow, crossbow, musket, throwing knives or a
 * mortar), before anything reaches the rules. Like every fight card, the
 * shooter stands on the left and the target on the right, over the target's ground.
 *
 * The target moves about (more, faster and jerkier with its Agility; see
 * targetPath.ts) and a crosshair drifts a little around where it's pointed (calmer
 * with the shooter's Wisdom or Agility; see crosshair.ts). useAimingGame.ts
 * runs it. The faint dashed ring on the target moves with it and is where a shot
 * hits; its small middle is a bullseye. The crosshair follows the mouse over the picture (the
 * system cursor is hidden there, see aimCard.css), with a little drift on top; WASD or the arrow
 * keys push it on top of that (see keyPush/), and a click, Space, Enter or a tap fires, once. A
 * target in a forest has a tree in front of a quarter of its spot that takes any
 * shot into it; the tree stays put, so the target can slip behind it. A missed first shot gets a second try, with a wider ring but less
 * damage. The card then says "On target!", "Bullseye!", "Hit the tree!" or
 * "Missed!" and sends the attack to the rules. A hit then plays its own fight card (with
 * the arrow or bullet, and the usual dodge roll), as before.
 *
 * Its look is in aimCard.css.
 */
import type { CSSProperties } from 'react'
import { findUnit, type Battle } from '../../../../battle/battleState'
import { terrainAt } from '../../../../battle/scenes/scenes'
import type { BattleUnit } from '../../../../battle/units'
import { BULLSEYE_RADIUS } from '../../../../config/aimingGame'
import { aimJudgementOf, aimResultText, aimTitle, RETRY_TEXT, type PendingShot } from './aimCard'
import type { AimPoint } from './aimWaves'
import { crosshairPlacement } from './crosshair'
import { hitRadius, isInHitRing, relativeTo, treeBand, type TreeSide } from './shotChecks'
import { Fighter, FightStage } from '../../fightCard/FightStage'
import { TimeBar } from '../TimeBar'
import type { BattleControls } from '../../controls/useBattleControls'
import { useAimingGame, type AimingGame } from './useAimingGame'
import { useSpaceKey } from '../useSpaceKey'
import './aimCard.css'

export const AimCard = ({ battle, shot, controls }: { battle: Battle; shot: PendingShot; controls: BattleControls }) => {
  const shooter = findUnit(battle, shot.unit)
  const target = findUnit(battle, shot.target)
  if (!shooter || !target) return null
  return <AimingStage battle={battle} shooter={shooter} target={target} controls={controls} />
}

/** The card once both fighters are known. (Hooks must run on every draw, so they live here, after the check above.) */
const AimingStage = ({ battle, shooter, target, controls }: { battle: Battle; shooter: BattleUnit; target: BattleUnit; controls: BattleControls }) => {
  const game = useAimingGame(battle, shooter, target, controls.finishShot)
  // WASD steers the crosshair here, so only Space or Enter (or a click or tap) fires.
  useSpaceKey(game.fire, { wasdFires: false })
  const result = aimJudgementOf(game.phase)
  return (
    // The holder catches the mouse moving over the card (pointer events bubble up to it from inside),
    // so the mouse aims. Its display: contents (aimCard.css) means it adds no box of its own to the layout.
    <div className="aim-card-host" {...game.pointer}>
      <FightStage
        battle={battle}
        actor={shooter}
        attackRow="idle"
        title={aimTitle(shooter, target)}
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
          // The whole target slides as it moves; the overlay inside it moves along (see AimOverlay).
          style={movedStyle(game.targetOffset)}
          overlay={<AimOverlay game={game} />}
        />
      </FightStage>
    </div>
  )
}

/** Under the fighters while aiming: what to do, and a bar for the time left. Between the shots, it says the first one missed. */
const AimHint = ({ game }: { game: AimingGame }) => {
  if (game.phase.kind === 'retry') return <p className="aim-step-title aim-retry">{RETRY_TEXT}</p>
  return (
    <div className="aim-game">
      <p className="aim-step-title">{game.second ? 'Second shot! Easier to hit, but weaker.' : 'Fire when the crosshair is on target!'}</p>
      <p className="aim-keys-hint">Mouse, WASD or arrows to aim, click, Space or Enter to shoot</p>
      {/* The bar shrinks over the time limit. A new key on the second shot starts a fresh bar. */}
      <TimeBar key={game.second ? 'second' : 'first'} className="aim-time-bar" duration={`${game.limitMs}ms`} />
    </div>
  )
}

/** The target's box slid by how far it moved: 1 target size is the box's whole width (translate's % is of the box itself). */
const movedStyle = (offset: AimPoint): CSSProperties => {
  return { transform: `translate(${offset.x * 100}%, ${offset.y * 100 * (6 / 7)}%)` }
}

/**
 * Over the target (inside its box, so it moves with it): the dashed ring where a shot hits
 * (wider on the second shot, which has no bullseye), the tree, and the crosshair. The crosshair and
 * tree aren't carried by the target, so they're drawn shifted back by how far it moved.
 */
const AimOverlay = ({ game }: { game: AimingGame }) => {
  const fromTarget = relativeTo(game.crosshair, game.targetOffset)
  return (
    <div className="aim-overlay" aria-hidden="true">
      <div className="aim-zone" style={sizeAcross(hitRadius(game.second))} />
      {!game.second && <div className="aim-bullseye" style={sizeAcross(BULLSEYE_RADIUS)} />}
      {game.tree && <AimTree side={game.tree} offset={game.targetOffset} />}
      <Crosshair point={fromTarget} on={isInHitRing(fromTarget, game.second)} />
    </div>
  )
}

/**
 * The tree in front of a target in a forest, over a quarter of the target's width on its side.
 * It's drawn inside the target's box (which slides as the target moves), so it sits in a holder
 * slid back the other way by the same amount: the two moves cancel out and the tree stands still
 * on the target's own spot, while the target moves behind it (n asked).
 */
const AimTree = ({ side, offset }: { side: Exclude<TreeSide, null>; offset: AimPoint }) => {
  const band = treeBand(side)
  const style: CSSProperties = { left: `${50 + band.from * 100}%`, width: `${(band.to - band.from) * 100}%` }
  return (
    <div className="aim-tree-holder" style={movedStyle({ x: -offset.x, y: -offset.y })}>
      <img className="aim-tree" src="/art/effects/aim-tree.svg" alt="" style={style} />
    </div>
  )
}

/** A circle's width as a share of the target's width: its diameter is twice its radius (a radius of 0.25 is 50%). */
const sizeAcross = (radius: number): CSSProperties => {
  return { width: `${radius * 200}%` }
}

/** The crosshair: a ring, four ticks and a dot, lit teal while it's on target. */
const Crosshair = ({ point, on }: { point: AimPoint; on: boolean }) => {
  return (
    <svg className={on ? 'aim-crosshair aim-crosshair-on' : 'aim-crosshair'} style={crosshairPlacement(point)} viewBox="-10 -10 20 20">
      <circle r={6} />
      <line x1={-10} y1={0} x2={-3} y2={0} />
      <line x1={3} y1={0} x2={10} y2={0} />
      <line x1={0} y1={-10} x2={0} y2={-3} />
      <line x1={0} y1={3} x2={0} y2={10} />
      <circle className="aim-crosshair-dot" r={1} />
    </svg>
  )
}
