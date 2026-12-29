/**
 * A ship's sailing played back (a sail event): the ship glides over the board along
 * its course, one tile at a time, turning to face each step's way as it goes: each step's
 * facing picks its picture (side-on for a left or right step, mirrored going left; the stern
 * going up and the bow going down; see src/naval/shipView.ts). While it
 * glides, the board leaves the ship off its tiles (see shipsAsShown.ts), so it's only
 * drawn here. Clicking skips to the end.
 *
 * Where it is comes from glidePath.ts, worked out again on every animation frame
 * (useElapsed) and set as left/top percentages of the board. The time per tile is
 * SAIL_MS_PER_TILE (src/config/naval.ts), scaled by the fight speed setting. With
 * the computer's "reduce motion" setting on, there's no glide: the ship appears at the end.
 */
import type { CSSProperties } from 'react'
import { SAIL_MS_PER_TILE } from '../../../config/naval'
import type { SailEvent } from '../../../naval/events'
import { findShip, type NavalBattle } from '../../../naval/navalBattle'
import { shownSideOf } from '../../../naval/shownSide'
import { ShipOnBoard } from '../board/SeaBoard'
import { glideMs, glidePose, type GlidePose } from './glidePath'
import { useDoneAfter, useElapsed, useNavalTime } from './useNavalClock'

export const ShipGlide = ({ event, battle, onDone }: { event: SailEvent; battle: NavalBattle; onDone: () => void }) => {
  const ship = findShip(battle, event.shipId)
  // Hooks (use...) must run on every draw, in the same order, so they come before any `if`.
  const time = useNavalTime()
  // No glide when motion should be kept down, or when the ship isn't there to draw.
  const msPerTile = ship && !prefersReducedMotion() ? SAIL_MS_PER_TILE * time : 0
  const elapsed = useElapsed()
  useDoneAfter(glideMs(event, msPerTile), onDone)
  if (!ship) return null
  // A sail recorded before ships were drawn side-on has no starting side: use the ship's own.
  // A course with no tiles at all counts as the ship staying on its own tile (it would otherwise be drawn at "NaN%").
  const path = event.path.length > 0 ? event.path : [ship.tile]
  const pose = glidePose({ ...event, path, startSide: event.startSide ?? shownSideOf(ship) }, elapsed, msPerTile)
  return (
    <div className="naval-glide-layer" onPointerDown={onDone} aria-label={`${ship.name} sails`}>
      <span className="naval-glide" style={placeOnBoard(battle, pose)}>
        <ShipOnBoard battle={battle} ship={{ ...ship, facing: pose.facing, shownSide: pose.shownSide }} />
      </span>
    </div>
  )
}

/** One tile's box at the pose's place, as percentages of the board (so it fits whatever size the board is). */
const placeOnBoard = (battle: NavalBattle, pose: GlidePose): CSSProperties => {
  const { cols, rows } = battle.sea
  return { left: `${(pose.x / cols) * 100}%`, top: `${(pose.y / rows) * 100}%`, width: `${100 / cols}%`, height: `${100 / rows}%` }
}

/** True when the computer asks for less motion (the "reduce motion" setting), like the land board checks. */
const prefersReducedMotion = (): boolean => {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}
