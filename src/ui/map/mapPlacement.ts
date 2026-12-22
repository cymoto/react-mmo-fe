/**
 * Where things go on the world map. Positions are in map units (the map is
 * MAP_WIDTH by MAP_HEIGHT, see src/config/map.ts) and turned into CSS
 * percents, so the map can be drawn at any width.
 */
import { KINGDOM_SPOT, MAP_HEIGHT, MAP_WIDTH } from '../../config/map'

/** A point on the map, in map units. */
export interface MapPoint {
  x: number
  y: number
}

/** How far along a village's road (from the castle) its bandit camp sits: 60% of the way. */
export const CAMP_SHARE_OF_ROAD = 0.6

/** How far below the castle its name label sits, in map units. */
const KINGDOM_LABEL_DROP = 6

/** A spot on the map as CSS left/top percents, for an element with "position: absolute". */
export function placeAt(spot: MapPoint): { left: string; top: string } {
  return { left: `${(spot.x * 100) / MAP_WIDTH}%`, top: `${(spot.y * 100) / MAP_HEIGHT}%` }
}

/** The point `share` of the way from `from` to `to` (0 is `from`, 1 is `to`, 0.5 halfway). */
export function pointAlong(from: MapPoint, to: MapPoint, share: number): MapPoint {
  return { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share }
}

/** Where a village's bandit camp is drawn: partway along the road from the castle to the village. */
export function campSpot(villageSpot: MapPoint): MapPoint {
  return pointAlong(KINGDOM_SPOT, villageSpot, CAMP_SHARE_OF_ROAD)
}

/** Where a convoy cart is drawn: `progress` of the way from its village to the castle. */
export function convoySpot(villageSpot: MapPoint, progress: number): MapPoint {
  return pointAlong(villageSpot, KINGDOM_SPOT, progress)
}

/** True when a convoy from this village drives leftwards to the castle, so its cart picture (facing right) is flipped. */
export function convoyFacesLeft(villageSpot: MapPoint): boolean {
  return KINGDOM_SPOT.x < villageSpot.x
}

/** Where the kingdom's name is written: just under the castle. */
export function kingdomLabelSpot(): MapPoint {
  return { x: KINGDOM_SPOT.x, y: KINGDOM_SPOT.y + KINGDOM_LABEL_DROP }
}
