/**
 * What a convoy is carrying, the troops riding with it, when it left its
 * village and when it reaches the kingdom. Shown under the map after
 * clicking a convoy cart. An ambushed convoy says it's stopped until the
 * player fights it out from the Mail. When no convoy is picked, a line says
 * when the next ones leave.
 */
import { isFrozen, type Convoy } from '../../map/convoys'
import { RESOURCE_KINDS } from '../../map/resources'
import { findVillage, type WorldMap } from '../../map/worldMap'
import { secondsUntil, secondsUntilNextConvoy } from '../countdowns'
import { formatDuration } from '../formatDuration'
import { TroopCountIcons } from '../TroopPicture'
import { ResourceAmounts } from './ResourceIcon'

export function ConvoyPanel({ convoy, map, onClose }: { convoy: Convoy; map: WorldMap; onClose: () => void }) {
  const from = findVillage(map, convoy.village)?.name ?? 'a village'
  const secondsLeft = secondsUntil(convoy.arrivesAt, map.clock)
  // Only the kinds it actually carries.
  const carried = RESOURCE_KINDS.filter((kind) => convoy.load[kind] > 0)
  return (
    <div className="away-notice convoy-panel" role="status">
      <div>
        <p>
          <strong>Convoy from {from}</strong>
        </p>
        <p className="shop-detail">
          Carrying:{' '}
          <ResourceAmounts kinds={carried} amounts={(kind) => convoy.load[kind]} />
        </p>
        <p className="shop-detail">
          Escort: <TroopCountIcons counts={convoy.troops} none="No escort" />
        </p>
        {isFrozen(convoy) ? (
          <p className="under-attack">Ambushed: stopped on the road until you fight. Open your Mail.</p>
        ) : (
          <p className="shop-detail">
            Left at {clockTime(convoy.leftAt)}. Arrives at {clockTime(convoy.arrivesAt)} (in {formatDuration(secondsLeft)}).
          </p>
        )}
      </div>
      <button type="button" className="small-button" onClick={onClose}>
        Close
      </button>
    </div>
  )
}

/** When no convoy is on the road: when the next ones leave. */
export function NextConvoys({ map }: { map: WorldMap }) {
  if (map.convoys.length > 0) return <p className="shop-detail">Click a convoy to see what it carries and who rides with it.</p>
  return <p className="shop-detail">No convoys on the roads. The next ones leave in {formatDuration(secondsUntilNextConvoy(map.clock))}.</p>
}

/** A moment as the player's own clock time, like "3:00:00 PM". */
function clockTime(moment: number): string {
  return new Date(moment).toLocaleTimeString()
}
