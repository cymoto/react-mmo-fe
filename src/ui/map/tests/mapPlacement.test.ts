import { describe, expect, it } from 'vitest'
import { KINGDOM_SPOT, MAP_HEIGHT, MAP_WIDTH, PORT_SPOT, VILLAGE_SPOTS } from '../../../config/map'
import { CAMP_SHARE_OF_ROAD } from '../../../config/map'
import { campSpot, convoyFacesLeft, convoySpot, mapRoads, placeAt, pointAlong, sideOfRoad, tooltipSides } from '../mapPlacement'

describe('placeAt', () => {
  it('turns map units into percents of the map', () => {
    expect(placeAt({ x: 0, y: 0 })).toEqual({ left: '0%', top: '0%' })
    expect(placeAt({ x: MAP_WIDTH, y: MAP_HEIGHT })).toEqual({ left: '100%', top: '100%' })
    expect(placeAt({ x: MAP_WIDTH / 2, y: MAP_HEIGHT / 4 })).toEqual({ left: '50%', top: '25%' })
  })
})

describe('pointAlong', () => {
  it('is the start at 0, the end at 1, and between in between', () => {
    const from = { x: 0, y: 10 }
    const to = { x: 20, y: 30 }
    expect(pointAlong(from, to, 0)).toEqual(from)
    expect(pointAlong(from, to, 1)).toEqual(to)
    expect(pointAlong(from, to, 0.5)).toEqual({ x: 10, y: 20 })
  })
})

describe('the things on the roads', () => {
  const village = { x: KINGDOM_SPOT.x + 40, y: KINGDOM_SPOT.y - 20 }

  it('puts a bandit camp partway from the castle to the village', () => {
    expect(campSpot(village)).toEqual(pointAlong(KINGDOM_SPOT, village, CAMP_SHARE_OF_ROAD))
  })

  it('starts a convoy at its village and ends it at the castle', () => {
    expect(convoySpot(village, 0)).toEqual(village)
    expect(convoySpot(village, 1)).toEqual(KINGDOM_SPOT)
  })

  it('flips a cart that drives leftwards to the castle', () => {
    expect(convoyFacesLeft(village)).toBe(true)
    expect(convoyFacesLeft({ x: KINGDOM_SPOT.x - 40, y: KINGDOM_SPOT.y })).toBe(false)
  })
})

describe('the roads on the map', () => {
  it('runs one road from the castle to each village', () => {
    const villageRoads = mapRoads().filter((road) => road.from === KINGDOM_SPOT)
    expect(villageRoads.map((road) => road.to)).toEqual(VILLAGE_SPOTS)
  })

  it('also runs a road from the port to the castle (only for looks)', () => {
    expect(mapRoads()).toContainEqual({ from: PORT_SPOT, to: KINGDOM_SPOT })
    expect(mapRoads()).toHaveLength(VILLAGE_SPOTS.length + 1)
  })
})

describe('sideOfRoad', () => {
  it('moves a road sideways by the distance, keeping its direction', () => {
    const road = { from: { x: 0, y: 0 }, to: { x: 10, y: 0 } }
    expect(sideOfRoad(road, 1)).toEqual({ from: { x: 0, y: 1 }, to: { x: 10, y: 1 } })
    expect(sideOfRoad(road, -2)).toEqual({ from: { x: 0, y: -2 }, to: { x: 10, y: -2 } })
  })

  it('works for a slanted road too', () => {
    const side = sideOfRoad({ from: { x: 0, y: 0 }, to: { x: 3, y: 4 } }, 5)
    expect(side.from.x).toBeCloseTo(-4)
    expect(side.from.y).toBeCloseTo(3)
    expect(side.to.x).toBeCloseTo(-1)
    expect(side.to.y).toBeCloseTo(7)
  })
})

// A convoy's progress comes from the map's clock (see convoyProgress in src/map/convoys). A trip
// that takes no time gives 0 / 0, which isn't a number, so the cart must still be drawn on its road.
describe('convoySpot with odd progress', () => {
  const village = VILLAGE_SPOTS[0]

  it('puts a cart with progress that is not a number at its village', () => {
    expect(convoySpot(village, Number.NaN)).toEqual(village)
  })

  it('keeps a cart on its road for progress under 0 or over 1', () => {
    expect(convoySpot(village, -0.5)).toEqual(village)
    expect(convoySpot(village, 1.5)).toEqual(KINGDOM_SPOT)
  })
})

describe('tooltipSides', () => {
  it('opens a tooltip below and to the right of a town in the top-left, so the map edge does not cut it off', () => {
    expect(tooltipSides({ x: 10, y: 10 })).toEqual({ below: true, toTheRight: true })
  })

  it('opens it above and to the left for a town in the bottom-right', () => {
    expect(tooltipSides({ x: MAP_WIDTH - 10, y: MAP_HEIGHT - 10 })).toEqual({ below: false, toTheRight: false })
  })
})
