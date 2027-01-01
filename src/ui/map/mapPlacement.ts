/**
 * Where things go on the world map. Positions are in map units (the map is
 * MAP_WIDTH by MAP_HEIGHT, see src/config/map.ts) and turned into CSS
 * percents, so the map can be drawn at any width.
 */
import { CAMP_SHARE_OF_ROAD, KINGDOM_SPOT, MAP_HEIGHT, MAP_WIDTH, PORT_SPOT, VILLAGE_SPOTS } from '../../config/map'

/** A point on the map, in map units. */
export interface MapPoint {
  x: number
  y: number
}

/** A straight road drawn on the map, from one point to another. */
export interface MapRoad {
  from: MapPoint
  to: MapPoint
}

/** How far below the castle its name label sits, in map units. */
const KINGDOM_LABEL_DROP = 6

/** A spot on the map as CSS left/top percents, for an element with "position: absolute". */
export const placeAt = (spot: MapPoint): { left: string; top: string } => {
  return { left: `${(spot.x * 100) / MAP_WIDTH}%`, top: `${(spot.y * 100) / MAP_HEIGHT}%` }
}

/** The point `share` of the way from `from` to `to` (0 is `from`, 1 is `to`, 0.5 halfway). */
export const pointAlong = (from: MapPoint, to: MapPoint, share: number): MapPoint => {
  return { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share }
}

/** Where a village's bandit camp is drawn: partway along the road from the castle to the village. */
export const campSpot = (villageSpot: MapPoint): MapPoint => {
  return pointAlong(KINGDOM_SPOT, villageSpot, CAMP_SHARE_OF_ROAD)
}

/** Where a convoy cart is drawn: `progress` of the way from its village to the castle. */
export const convoySpot = (villageSpot: MapPoint, progress: number): MapPoint => {
  return pointAlong(villageSpot, KINGDOM_SPOT, onTheRoad(progress))
}

/** A share of the road kept from 0 to 1 (a share that isn't a number, like 0 / 0 for a trip of no time, is the start), so a cart is never drawn off its road. */
const onTheRoad = (progress: number): number => {
  return progress >= 0 ? Math.min(1, progress) : 0
}

/** True when a convoy from this village drives leftwards to the castle, so its cart picture (facing right) is flipped. */
export const convoyFacesLeft = (villageSpot: MapPoint): boolean => {
  return KINGDOM_SPOT.x < villageSpot.x
}

/** Where the kingdom's name is written: just under the castle. */
export const kingdomLabelSpot = (): MapPoint => {
  return { x: KINGDOM_SPOT.x, y: KINGDOM_SPOT.y + KINGDOM_LABEL_DROP }
}

/**
 * Every road drawn on the map: one from the castle to each village (the convoys drive these),
 * and one from the port to the castle. The port's road is only for looks: it changes no trip
 * times (n: "the road from the port to the main kingdom is only for looks").
 */
export const mapRoads = (): MapRoad[] => {
  const villageRoads = VILLAGE_SPOTS.map((spot) => ({ from: KINGDOM_SPOT, to: spot }))
  return [...villageRoads, { from: PORT_SPOT, to: KINGDOM_SPOT }]
}

/**
 * The same road moved sideways by `distance` map units (to one side for a positive distance,
 * the other side for a negative one). Used to draw the wheel ruts and the edges along a road.
 * "Sideways" is the direction at a right angle to the road: for a road going (dx, dy),
 * that's (-dy, dx), scaled to the distance.
 */
export const sideOfRoad = (road: MapRoad, distance: number): MapRoad => {
  const dx = road.to.x - road.from.x
  const dy = road.to.y - road.from.y
  const length = Math.hypot(dx, dy) || 1
  const shift = { x: (-dy / length) * distance, y: (dx / length) * distance }
  const move = (point: MapPoint) => ({ x: point.x + shift.x, y: point.y + shift.y })
  return { from: move(road.from), to: move(road.to) }
}

/** Which way a town's tooltip opens from the town: downwards or upwards, and rightwards or leftwards. */
export interface TooltipSides {
  below: boolean
  toTheRight: boolean
}

/**
 * Which way a town's tooltip opens, so it stays on the map (the map cuts off anything past its edge):
 * towards the middle of the map, so below a town in the top half and right of a town in the left half.
 */
export const tooltipSides = (spot: MapPoint): TooltipSides => {
  return { below: spot.y < MAP_HEIGHT / 2, toTheRight: spot.x < MAP_WIDTH / 2 }
}
