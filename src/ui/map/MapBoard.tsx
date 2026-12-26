/**
 * The map itself: grass, the shore down the left edge with the port town
 * on it, a road from the castle to each village, the castle, the villages
 * with their next-convoy timers and per-second counters, and the convoys.
 *
 * Everything is placed by percent of the map's size (positions come from
 * src/config/map.ts), so the map can be any width. Convoys are drawn
 * partway along their road, worked out from the map's clock, and CSS
 * "transition" slides them smoothly between ticks.
 */
import { KINGDOM_SPOT, MAP_HEIGHT, MAP_WIDTH, PORT_SPOT, SHORE_WIDTH, VILLAGE_SPOTS } from '../../config/map'
import { convoyProgress, isFrozen, type Convoy } from '../../map/convoys/convoys'
import { RESOURCE_KINDS } from '../../map/resources'
import { villageRates, type Village } from '../../map/villages'
import type { WorldMap } from '../../map/worldMap'
import { classNames } from '../shared/classNames'
import { clockCountdown, msUntilNextConvoy } from '../shared/text/countdowns'
import { campLabel, convoyLabel } from './text/convoyText'
import { campSpot, convoyFacesLeft, convoySpot, kingdomLabelSpot, placeAt } from './mapPlacement'
import { rateText } from './text/rateText'
import { convoyTimerTitle, rateTitle, upkeepLabel, UPKEEP_TITLE } from './text/villageLabels'
import { hasGarrison } from '../../map/garrison/garrison'
import { ResourceIcon } from './ResourceIcon'
import { MAP_ART } from '../art/art'

/** What the Port panel's open/closed state uses for the port in place of a village id. */
export const PORT_PICK_ID = 'port'

/**
 * The whole map. `picked` is the id of the village whose panel is open (it's drawn highlighted);
 * `onPick` and `onPickConvoy` tell the Map screen which village or convoy was clicked.
 * Villages are matched to their spots by their place in the list: the first village sits on
 * VILLAGE_SPOTS[0], and so on.
 */
export function MapBoard({
  map,
  picked,
  onPick,
  onPickConvoy,
  upkeepOf,
  portNeedsYou,
}: {
  map: WorldMap
  /** The id of the open village, or PORT_PICK_ID when the port's panel is open. */
  picked: string | null
  onPick: (id: string) => void
  onPickConvoy: (id: string) => void
  /** What a village's garrison troops cost a day, in copper (shown above villages with a garrison). */
  upkeepOf: (villageId: string) => number
  /** True while pirates wait to be fought (a trip stopped at sea, or a raid): the port gets a red "!". */
  portNeedsYou: boolean
}) {
  return (
    <div className="world-map" style={{ aspectRatio: `${MAP_WIDTH} / ${MAP_HEIGHT}` }}>
      <Shore />
      <PortOnMap picked={picked === PORT_PICK_ID} alert={portNeedsYou} onPick={() => onPick(PORT_PICK_ID)} />
      <Roads />
      <KingdomOnMap name={map.kingdomName} />
      {map.villages.map((village, index) => (
        <VillageOnMap
          key={village.id}
          village={village}
          index={index}
          picked={village.id === picked}
          onPick={onPick}
          clock={map.clock}
          upkeep={upkeepOf(village.id)}
        />
      ))}
      {map.villages.map((village, index) => village.banditCamp && <CampOnMap key={`camp-${village.id}`} village={village} index={index} />)}
      {map.convoys.map((convoy) => (
        <ConvoyOnMap key={convoy.id} convoy={convoy} map={map} onPick={onPickConvoy} />
      ))}
    </div>
  )
}

/** The castle in the middle, with the kingdom's name under it once the player has named it. */
function KingdomOnMap({ name }: { name: string | null }) {
  return (
    <>
      <img className="map-castle" src="/art/map/castle.svg" alt={name ?? 'The kingdom'} style={placeAt(KINGDOM_SPOT)} />
      {name && (
        <span className="map-label map-kingdom-label" style={placeAt(kingdomLabelSpot())}>
          {name}
        </span>
      )}
    </>
  )
}

/** The shore strip down the map's left edge: sea, foam and sand, its picture repeated from top to bottom (see .map-shore in map.css). */
function Shore() {
  return <div className="map-shore" style={{ width: `${(SHORE_WIDTH * 100) / MAP_WIDTH}%`, backgroundImage: `url('${MAP_ART.shore}')` }} aria-hidden="true" />
}

/** The port town on the shore: a button like a village's, with "Port" under it and a red "!" while pirates wait to be fought. */
function PortOnMap({ picked, alert, onPick }: { picked: boolean; alert: boolean; onPick: () => void }) {
  return (
    <div className="map-village map-port" style={placeAt(PORT_SPOT)}>
      <button type="button" className={classNames('village-button', picked && 'village-picked')} onClick={onPick} title="The port town">
        <img src={MAP_ART.portTown} alt="Port town" />
        {alert && (
          <span className="map-convoy-alert" aria-label="Pirates wait to be fought">
            !
          </span>
        )}
      </button>
      <span className="map-label">Port</span>
    </div>
  )
}

/** A bandit camp: a small red tent with a campfire, partway along the village's road. */
function CampOnMap({ village, index }: { village: Village; index: number }) {
  const at = campSpot(VILLAGE_SPOTS[index])
  const label = campLabel(village.name)
  return (
    <svg className="map-camp" style={placeAt(at)} viewBox="0 0 12 10" shapeRendering="crispEdges" role="img" aria-label={label}>
      <title>{label}</title>
      <polygon points="1,9 5,2 9,9" fill="#b91c1c" stroke="#1b1f2a" strokeWidth={0.6} />
      <rect x={4.4} y={6} width={1.2} height={3} fill="#1b1f2a" />
      <rect x={9.5} y={7.5} width={2} height={1.5} fill="#6b4a2a" />
      <rect x={10} y={6} width={1} height={1.5} fill="#f59e0b" />
    </svg>
  )
}

/** A dirt road from the castle to each village: a dark edge line with a sandy line on top. */
function Roads() {
  return (
    <svg className="map-roads" viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
      {VILLAGE_SPOTS.map((spot, index) => (
        <g key={index}>
          <line x1={KINGDOM_SPOT.x} y1={KINGDOM_SPOT.y} x2={spot.x} y2={spot.y} stroke="#5a3e22" strokeWidth={3} />
          <line x1={KINGDOM_SPOT.x} y1={KINGDOM_SPOT.y} x2={spot.x} y2={spot.y} stroke="#c8a46a" strokeWidth={2} strokeDasharray="3 0.6" />
        </g>
      ))}
    </svg>
  )
}

/**
 * One village: when its next convoy leaves, its garrison's upkeep (once it has a garrison),
 * what it makes per second, its picture (a button) and its name. Hovering any label says what it is.
 */
function VillageOnMap({
  village,
  index,
  picked,
  onPick,
  clock,
  upkeep,
}: {
  village: Village
  index: number
  picked: boolean
  onPick: (id: string) => void
  clock: number
  upkeep: number
}) {
  const rates = villageRates(village)
  return (
    <div className="map-village" style={placeAt(VILLAGE_SPOTS[index])}>
      <span className="convoy-timer" title={convoyTimerTitle()}>
        Convoy in {clockCountdown(msUntilNextConvoy(clock))}
      </span>
      {hasGarrison(village) && (
        <span className="convoy-timer village-upkeep" title={UPKEEP_TITLE}>
          {upkeepLabel(upkeep)}
        </span>
      )}
      <ul className="village-counter" aria-label={`What ${village.name} makes per second`}>
        {RESOURCE_KINDS.map((kind) => (
          <li key={kind} title={rateTitle(kind)}>
            <ResourceIcon kind={kind} title={rateTitle(kind)} />
            {rateText(rates[kind])}/s
          </li>
        ))}
      </ul>
      {/* data-testid is a name for the smoke tests (see smoke/README.md): the first village is "village-0". */}
      <button type="button" className={classNames('village-button', picked && 'village-picked')} data-testid={`village-${index}`} onClick={() => onPick(village.id)}>
        <img src="/art/map/village.svg" alt="" />
      </button>
      <span className="map-label">{village.name}</span>
    </div>
  )
}

/**
 * A convoy cart partway along its road. Clicking it shows what it carries, its escort and when it arrives.
 * An ambushed (frozen) cart stays where it stopped, with a red glow and a "!" over it.
 */
function ConvoyOnMap({ convoy, map, onPick }: { convoy: Convoy; map: WorldMap; onPick: (id: string) => void }) {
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
