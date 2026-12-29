import { describe, expect, it } from 'vitest'
import { CANNON_RANGE } from '../../config/naval'
import { inBroadside } from '../cannons'
import { courseCannonReach, courseStepColours, stepColour } from '../courseLook'
import { shipMove } from '../ships'
import { makeTestBattle, makeTestShip } from './testNaval'

describe('the course arrow’s colour for each step', () => {
  it('is green up to half the moves, yellow after that and red on the last move', () => {
    // A ship with 6 moves: steps 1-3 green, 4-5 yellow, 6 red.
    expect([1, 2, 3, 4, 5, 6].map((step) => stepColour(step, 6))).toEqual(['green', 'green', 'green', 'yellow', 'yellow', 'red'])
    // 3 moves: half is 1.5, so step 1 green, step 2 yellow, step 3 red.
    expect([1, 2, 3].map((step) => stepColour(step, 3))).toEqual(['green', 'yellow', 'red'])
  })

  it('makes the last move red even when it is also within half (a ship of 1 or 2 moves)', () => {
    expect(stepColour(1, 1)).toBe('red')
    expect([1, 2].map((step) => stepColour(step, 2))).toEqual(['green', 'red'])
  })

  it('gives one colour per step of the arrow (none for the ship’s own tile)', () => {
    const ship = makeTestShip({ id: 'p1', tile: { x: 2, y: 2 }, facing: 'right' })
    const moves = shipMove(ship)
    const arrow = [{ x: 2, y: 2 }, { x: 3, y: 2 }, { x: 4, y: 2 }]
    expect(courseStepColours(ship, arrow)).toEqual([stepColour(1, moves), stepColour(2, moves)])
    expect(courseStepColours(ship, [{ x: 2, y: 2 }])).toEqual([])
  })

  it('counts the moves the ship already sailed this turn', () => {
    const ship = makeTestShip({ id: 'p1', tile: { x: 2, y: 2 }, facing: 'right', movesUsed: 1 })
    const moves = shipMove(ship)
    const arrow = [{ x: 2, y: 2 }, { x: 3, y: 2 }]
    expect(courseStepColours(ship, arrow)).toEqual([stepColour(2, moves)])
  })
})

describe('the cannons’ reach at the end of the course arrow', () => {
  it('is both broadside bands from the arrow’s end, facing the way of its last step', () => {
    const ship = makeTestShip({ id: 'p1', tile: { x: 2, y: 5 }, facing: 'right' })
    const battle = makeTestBattle([ship])
    // Sails right one tile, then up: ends on 3,4 facing up, so its sides point left and right.
    const arrow = [{ x: 2, y: 5 }, { x: 3, y: 5 }, { x: 3, y: 4 }]
    const reach = courseCannonReach(battle, ship, arrow)
    const atEnd = { ...ship, tile: { x: 3, y: 4 }, facing: 'up' as const }
    expect(reach.length).toBeGreaterThan(0)
    for (const tile of reach) expect(inBroadside(atEnd, 'port', tile) || inBroadside(atEnd, 'starboard', tile)).toBe(true)
    expect(reach).toContainEqual({ x: 3 + CANNON_RANGE, y: 4 })
    expect(reach).toContainEqual({ x: 2, y: 3 })
    // Not ahead of it.
    expect(reach).not.toContainEqual({ x: 3, y: 2 })
  })

  it('leaves out a side that already fired this turn', () => {
    const ship = makeTestShip({ id: 'p1', tile: { x: 2, y: 5 }, facing: 'right', firedPort: true })
    const battle = makeTestBattle([ship])
    // Facing up at the end: port is to the left, starboard to the right.
    const reach = courseCannonReach(battle, ship, [{ x: 2, y: 5 }, { x: 3, y: 5 }, { x: 3, y: 4 }])
    expect(reach.some((tile) => tile.x < 3)).toBe(false)
    expect(reach.some((tile) => tile.x > 3)).toBe(true)
  })

  it('is nothing for a ship with no cannons (a Transport)', () => {
    const ship = makeTestShip({ id: 'p1', kind: 'transport', tile: { x: 2, y: 5 }, facing: 'right' })
    expect(courseCannonReach(makeTestBattle([ship]), ship, [{ x: 2, y: 5 }, { x: 3, y: 5 }])).toEqual([])
  })

  it('is nothing until the arrow has a step', () => {
    const ship = makeTestShip({ id: 'p1', tile: { x: 2, y: 5 }, facing: 'right' })
    expect(courseCannonReach(makeTestBattle([ship]), ship, [{ x: 2, y: 5 }])).toEqual([])
  })

  it('stays on the sea', () => {
    const ship = makeTestShip({ id: 'p1', tile: { x: 0, y: 1 }, facing: 'down' })
    const reach = courseCannonReach(makeTestBattle([ship]), ship, [{ x: 0, y: 1 }, { x: 0, y: 2 }])
    expect(reach.every((tile) => tile.x >= 0 && tile.y >= 0 && tile.x < 16 && tile.y < 10)).toBe(true)
  })
})
