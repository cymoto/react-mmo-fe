import { describe, expect, it } from 'vitest'
import { KINGDOM_SPOT, MAP_HEIGHT, MAP_WIDTH } from '../../../config/map'
import { CAMP_SHARE_OF_ROAD, campSpot, convoyFacesLeft, convoySpot, placeAt, pointAlong } from '../mapPlacement'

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
