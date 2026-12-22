/**
 * What a convoy is carrying, when it left its village and when it reaches
 * the kingdom. Shown under the map after clicking a convoy cart. When no
 * convoy is picked, a line says when the next ones leave.
 */
import { CONVOY_EVERY_MS } from '../../config/map'
import type { Convoy } from '../../game/map/convoys'
import { RESOURCE_KINDS } from '../../game/map/resources'
import { findVillage, type WorldMap } from '../../game/map/worldMap'
import { formatDuration } from '../formatDuration'
import { ResourceAmount } from './ResourceIcon'

export function ConvoyPanel({ convoy, map, onClose }: { convoy: Convoy; map: WorldMap; onClose: () => void }) {
  const from = findVillage(map, convoy.village)?.name ?? 'a village'
  const secondsLeft = Math.max(0, Math.ceil((convoy.arrivesAt - map.clock) / 1000))
  const carried = RESOURCE_KINDS.filter((kind) => convoy.load[kind] > 0)
  return (
    <div className="away-notice convoy-panel" role="status">
      <div>
        <p>
          <strong>Convoy from {from}</strong>
        </p>
        <p className="shop-detail">
          Carrying:{' '}
          {carried.map((kind) => (
            <ResourceAmount key={kind} kind={kind} amount={convoy.load[kind]} />
          ))}
        </p>
        <p className="shop-detail">
          Left at {clockTime(convoy.leftAt)}. Arrives at {clockTime(convoy.arrivesAt)} (in {formatDuration(secondsLeft)}).
        </p>
      </div>
      <button type="button" className="small-button" onClick={onClose}>
        Close
      </button>
    </div>
  )
}

/** When no convoy is on the road: when the next ones leave. */
export function NextConvoys({ map }: { map: WorldMap }) {
  if (map.convoys.length > 0) return <p className="shop-detail">Click a convoy to see what it carries.</p>
  const seconds = Math.ceil((CONVOY_EVERY_MS - (map.clock % CONVOY_EVERY_MS)) / 1000)
  return <p className="shop-detail">No convoys on the roads. The next ones leave in {formatDuration(seconds)}.</p>
}

/** A moment as the player's own clock time, like "3:00:00 PM". */
function clockTime(moment: number): string {
  return new Date(moment).toLocaleTimeString()
}
