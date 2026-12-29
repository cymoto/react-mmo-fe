import { VILLAGE_SPOTS } from '../../config/map'
import { convoyProgress, isFrozen, type Convoy } from '../../map/convoys/convoys'
import type { WorldMap } from '../../map/worldMap'
import { classNames } from '../shared/classNames'
import { convoyFacesLeft, convoySpot, placeAt } from './mapPlacement'
import { convoyLabel } from './text/convoyText'

/**
 * A convoy cart partway along its road. Clicking it shows what it carries, its escort and when it arrives.
 * An ambushed (frozen) cart stays where it stopped, with a red glow and a "!" over it.
 */
export const ConvoyOnMap = ({ convoy, map, onPick }: { convoy: Convoy; map: WorldMap; onPick: (id: string) => void }) => {
  const index = map.villages.findIndex((village) => village.id === convoy.village)
  // A convoy from a village that's no longer on the map has no road to be drawn on.
  if (index < 0) return null
  const from = VILLAGE_SPOTS[index]
  const frozen = isFrozen(convoy)
  const label = convoyLabel(map.villages[index].name, frozen)
  // Turn the cart to face the way it's going (the picture faces right).
  const flip = convoyFacesLeft(from) ? { transform: 'scaleX(-1)' } : undefined
  return (
    <button
      type="button"
      className={classNames('map-convoy', frozen && 'map-convoy-frozen')}
      title={label}
      onClick={() => onPick(convoy.id)}
      style={placeAt(convoySpot(from, convoyProgress(convoy, map.clock)))}
    >
      <img src="/art/map/convoy.svg" alt={label} style={flip} />
      {frozen && (
        <span className="map-convoy-alert" aria-hidden="true">
          !
        </span>
      )}
    </button>
  )
}
