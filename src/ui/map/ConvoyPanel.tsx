/**
 * What a convoy is carrying, the troops riding with it, when it left its
 * village and when it reaches the kingdom. Shown under the map after
 * clicking a convoy cart. An ambushed convoy says it's stopped until the
 * player fights it out from the Mail. When no convoy is picked, a line says
 * when the next ones leave.
 */
import { isFrozen, type Convoy } from '../../map/convoys/convoys'
import type { WorldMap } from '../../map/worldMap'
import { secondsUntil, secondsUntilNextConvoy } from '../shared/text/countdowns'
import { formatDuration } from '../shared/text/formatDuration'
import { TroopCountIcons } from '../shared/TroopPicture'
import { convoyOrigin } from './text/convoyText'
import { CarriedAmounts } from './HeldAmounts'

export const ConvoyPanel = ({ convoy, map, onClose }: { convoy: Convoy; map: WorldMap; onClose: () => void }) => {
  return (
    <div className="away-notice convoy-panel" role="status">
      <div>
        <p>
          <strong>Convoy from {convoyOrigin(map, convoy)}</strong>
        </p>
        <p className="shop-detail">
          Carrying: <CarriedAmounts load={convoy.load} />
        </p>
        <p className="shop-detail">
          Escort: <TroopCountIcons counts={convoy.troops} none="No escort" />
        </p>
        {isFrozen(convoy) ? (
          <p className="under-attack">Ambushed: stopped on the road until you fight. Open your Mail.</p>
        ) : (
          <TripTimes convoy={convoy} clock={map.clock} />
        )}
      </div>
      <button type="button" className="small-button" onClick={onClose}>
        Close
      </button>
    </div>
  )
}

/** When a convoy on the move left, and when it gets to the kingdom (and how long that is from now). */
const TripTimes = ({ convoy, clock }: { convoy: Convoy; clock: number }) => {
  return (
    <p className="shop-detail">
      Left at {clockTime(convoy.leftAt)}. Arrives at {clockTime(convoy.arrivesAt)} (in {formatDuration(secondsUntil(convoy.arrivesAt, clock))}).
    </p>
  )
}

/** When no convoy is on the road: when the next ones leave. */
export const NextConvoys = ({ map }: { map: WorldMap }) => {
  if (map.convoys.length > 0) return <p className="shop-detail">Click a convoy to see what it carries and who rides with it.</p>
  return <p className="shop-detail">No convoys on the roads. The next ones leave in {formatDuration(secondsUntilNextConvoy(map.clock))}.</p>
}

/** A moment as the player's own clock time, like "3:00:00 PM". */
const clockTime = (moment: number): string => {
  return new Date(moment).toLocaleTimeString()
}
