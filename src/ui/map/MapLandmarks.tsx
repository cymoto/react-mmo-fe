/**
 * The fixed landmarks on the world map (part of MapBoard.tsx): the castle with
 * the kingdom's name, the shore strip and the port town on it, the roads, and
 * any bandit camps. Placed by percent of the map's size (see mapPlacement.ts).
 */
import { KINGDOM_SPOT, MAP_HEIGHT, MAP_WIDTH, PORT_SPOT, SHORE_WIDTH, VILLAGE_SPOTS } from '../../config/map'
import type { Village } from '../../map/villages'
import { MAP_ART } from '../art/art'
import { classNames } from '../shared/classNames'
import { campSpot, kingdomLabelSpot, placeAt } from './mapPlacement'
import { campLabel } from './text/convoyText'

/** The castle in the middle, with the kingdom's name under it once the player has named it. */
export function KingdomOnMap({ name }: { name: string | null }) {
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
export function Shore() {
  return <div className="map-shore" style={{ width: `${(SHORE_WIDTH * 100) / MAP_WIDTH}%`, backgroundImage: `url('${MAP_ART.shore}')` }} aria-hidden="true" />
}

/** The port town on the shore: a button like a village's, with "Port" under it and a red "!" while pirates wait to be fought. */
export function PortOnMap({ picked, alert, onPick }: { picked: boolean; alert: boolean; onPick: () => void }) {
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
export function CampOnMap({ village, index }: { village: Village; index: number }) {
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
export function Roads() {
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
