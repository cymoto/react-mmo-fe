/**
 * A broadside played back over the board: one cannonball per cannon that
 * fired flies from the ship to the target, then lands as a splash (a miss)
 * or a burst (a hit), and the hull damage shows over the target.
 *
 * The balls move with a CSS animation (naval.css, "naval-ball-fly") between
 * two points given as CSS variables (--x0, --y0 to --x1, --y1, in percent of
 * the board), so React only has to draw them once.
 */
import type { CSSProperties } from 'react'
import type { Tile } from '../../../battle/grid'
import type { BroadsideEvent } from '../../../naval/events'
import type { Sea } from '../../../naval/sea'
import { NavalArt } from '../board/NavalArt'
import { NAVAL_ART } from '../board/navalArt'
import { BALL_FLIGHT_MS, BALL_GAP_MS, IMPACT_MS, SHOT_LINGER_MS } from './timing'
import { useDoneAfter, useNavalTime } from './useNavalClock'

export const CannonShots = ({ event, sea, onDone }: { event: BroadsideEvent; sea: Sea; onDone: () => void }) => {
  const time = useNavalTime()
  const lastLanding = (BALL_FLIGHT_MS + BALL_GAP_MS * (event.cannons - 1)) * time
  useDoneAfter(lastLanding + (IMPACT_MS + SHOT_LINGER_MS) * time, onDone)
  const balls = Array.from({ length: event.cannons }, (_, index) => index)
  return (
    <div className="naval-shots" onPointerDown={onDone} aria-label={`${event.side} broadside`}>
      {balls.map((index) => (
        <CannonBall key={index} event={event} sea={sea} index={index} time={time} />
      ))}
      <span className="naval-shot-label" style={{ ...pointOn(sea, event.to), animationDelay: `${lastLanding}ms` }}>
        {shotText(event)}
      </span>
    </div>
  )
}

/** One cannonball and where it lands. The first `hits` balls hit; the rest splash into the sea. */
const CannonBall = ({ event, sea, index, time }: { event: BroadsideEvent; sea: Sea; index: number; time: number }) => {
  const delay = BALL_GAP_MS * index * time
  const flight = BALL_FLIGHT_MS * time
  const landing = scatter(event.to, index)
  const start = pointOn(sea, event.from)
  const end = pointOn(sea, landing)
  const flying = { '--x0': start.left, '--y0': start.top, '--x1': end.left, '--y1': end.top, animationDuration: `${flight}ms`, animationDelay: `${delay}ms` } as CSSProperties
  const impact = { ...end, animationDuration: `${IMPACT_MS * time}ms`, animationDelay: `${delay + flight}ms` }
  const hit = index < event.hits
  return (
    <>
      <span className="naval-ball" style={flying}>
        <NavalArt src={NAVAL_ART.cannonball} fallback="naval-ball-box" />
      </span>
      <span className={hit ? 'naval-impact naval-impact-hit' : 'naval-impact'} style={impact}>
        {hit ? <span className="naval-burst" /> : <NavalArt src={NAVAL_ART.splash} fallback="naval-splash-box" />}
      </span>
    </>
  )
}

/** Spreads the balls a little around the target tile, so they don't all land on one spot. */
const scatter = (tile: Tile, index: number): Tile => {
  const offsets = [
    [-0.25, -0.2],
    [0.25, 0.15],
    [-0.15, 0.3],
    [0.2, -0.3],
  ]
  const [dx, dy] = offsets[index % offsets.length]
  return { x: tile.x + dx, y: tile.y + dy }
}

/** The middle of a tile, as left/top percentages of the board. */
const pointOn = (sea: Sea, tile: Tile): { left: string; top: string } => {
  return { left: `${((tile.x + 0.5) / sea.cols) * 100}%`, top: `${((tile.y + 0.5) / sea.rows) * 100}%` }
}

const shotText = (event: BroadsideEvent): string => {
  if (event.sunk) return 'Sunk!'
  return event.hits === 0 ? 'All miss' : `−${event.damage} hull`
}
