/**
 * The fixed landmarks on the world map (part of MapBoard.tsx): the castle with
 * the kingdom's name, the shore strip and the port town on it, the roads (one to
 * each village and one to the port), and any bandit camps. Placed by percent of the map's size (see mapPlacement.ts).
 */
import { KINGDOM_SPOT, MAP_HEIGHT, MAP_WIDTH, PORT_SPOT, SHORE_WIDTH, VILLAGE_SPOTS } from '../../config/map'
import type { Village } from '../../map/villages'
import { MAP_ART } from '../art/art'
import { classNames } from '../shared/classNames'
import { campSpot, kingdomLabelSpot, mapRoads, placeAt, sideOfRoad, type MapRoad } from './mapPlacement'
import { campLabel } from './text/convoyText'
import { TownPadlock } from './VillageOnMap'
import { LockedTownTooltip, useHoverOrTapTooltip } from './LockedTownTooltip'

/** The castle in the middle, with the kingdom's name under it once the player has named it. */
export const KingdomOnMap = ({ name }: { name: string | null }) => {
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
export const Shore = () => {
  return <div className="map-shore" style={{ width: `${(SHORE_WIDTH * 100) / MAP_WIDTH}%`, backgroundImage: `url('${MAP_ART.shore}')` }} aria-hidden="true" />
}

/**
 * The port town on the shore: a button like a village's, with "Port" under it and a red "!" while pirates
 * wait to be fought. While it's locked (see map/townUnlocks.ts) it's greyed out with a padlock, and
 * hovering it (or tapping it on a phone) shows which quest unlocks it (LockedTownTooltip.tsx).
 */
export const PortOnMap = ({
  picked,
  alert,
  locked,
  lockedTooltip,
  onPick,
}: {
  picked: boolean
  alert: boolean
  locked: boolean
  /** While it's locked, how to unlock it (which quest to win), shown on hover or tap; null for none. */
  lockedTooltip: string | null
  onPick: () => void
}) => {
  const tooltip = useHoverOrTapTooltip()
  const tooltipText = locked ? lockedTooltip : null
  return (
    <div className={classNames('map-village map-port', locked && 'map-town-locked')} style={placeAt(PORT_SPOT)} ref={tooltip.anchorRef} {...tooltip.anchorProps}>
      <button
        type="button"
        className={classNames('village-button', picked && 'village-picked')}
        onClick={onPick}
        // The browser's own tooltip (title) only when there's no quest text, so two don't show at once.
        title={tooltipText ? undefined : locked ? 'The port town is locked' : 'The port town'}
        data-testid="port-town"
        data-locked={locked}
      >
        <img src={MAP_ART.portTown} alt="Port town" />
        {locked && <TownPadlock />}
        {alert && (
          <span className="map-convoy-alert" aria-label="Pirates wait to be fought">
            !
          </span>
        )}
      </button>
      <span className="map-label">Port</span>
      {tooltip.shown && tooltipText && <LockedTownTooltip text={tooltipText} spot={PORT_SPOT} />}
    </div>
  )
}

/** A bandit camp: two tents, a campfire, stakes and a black flag, partway along the village's road. */
export const CampOnMap = ({ village, index }: { village: Village; index: number }) => {
  const label = campLabel(village.name)
  return <img className="map-camp" src={MAP_ART.banditCamp} style={placeAt(campSpot(VILLAGE_SPOTS[index]))} alt={label} title={label} />
}

/** How wide a road is drawn, in map units: its dark edge, and the dirt on top of it. */
const ROAD_EDGE_WIDTH = 3
const ROAD_DIRT_WIDTH = 2
/** How far each wheel rut sits from the middle of the road, and how thick it is (map units). */
const RUT_OFFSET = 0.45
const RUT_WIDTH = 0.22
/** The id of the dirt pattern the roads are filled with (SVG finds a pattern by its id). */
const DIRT_PATTERN_ID = 'map-road-dirt'

/**
 * The roads: a dirt road from the castle to each village, and one from the port to the
 * castle (that one is only for looks). Each road is drawn in layers, bottom first:
 * a dark brown edge, the dirt (a small repeating picture, see roadDirt in
 * scripts/draw-map-art.mjs), and two thin worn wheel ruts along it.
 */
export const Roads = () => {
  return (
    <svg className="map-roads" viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        {/* A "pattern" is a small picture SVG repeats to fill a shape; here it fills each road's stroke with dirt. */}
        <pattern id={DIRT_PATTERN_ID} width={1.5} height={1.5} patternUnits="userSpaceOnUse">
          <image href={MAP_ART.roadDirt} width={1.5} height={1.5} />
        </pattern>
      </defs>
      {mapRoads().map((road, index) => (
        <RoadOnMap key={index} road={road} />
      ))}
    </svg>
  )
}

/** One road's layers: edge, dirt, then the two wheel ruts. */
const RoadOnMap = ({ road }: { road: MapRoad }) => {
  return (
    <g>
      <RoadLine road={road} stroke="#5a3e22" width={ROAD_EDGE_WIDTH} />
      <RoadLine road={road} stroke={`url(#${DIRT_PATTERN_ID})`} width={ROAD_DIRT_WIDTH} />
      {[RUT_OFFSET, -RUT_OFFSET].map((offset) => (
        <RoadLine key={offset} road={sideOfRoad(road, offset)} stroke="#9a7444" width={RUT_WIDTH} dashes="2.2 0.8" />
      ))}
    </g>
  )
}

/** A straight line along a road, in a colour (or pattern) and width, optionally dashed. */
const RoadLine = ({ road, stroke, width, dashes }: { road: MapRoad; stroke: string; width: number; dashes?: string }) => {
  return <line x1={road.from.x} y1={road.from.y} x2={road.to.x} y2={road.to.y} stroke={stroke} strokeWidth={width} strokeDasharray={dashes} />
}
