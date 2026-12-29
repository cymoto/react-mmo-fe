import { describe, expect, it } from 'vitest'
import { startMoving, type Mode } from '../battleModes'
import { afterWalkStep, drawnTile, isWalking, playsWalk, STEP_MS, walkRoute, walkStepDelay } from '../walkSteps'
import { testUnit } from '../../tests/fixtures'

const walking = (step: number): Extract<Mode, { kind: 'walking' }> => ({
  kind: 'walking',
  unit: 'a1',
  path: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }],
  step,
})

describe('walking', () => {
  it("starts the arrow at the picked adventurer's feet", () => {
    expect(startMoving(testUnit({ tile: { x: 2, y: 3 } }))).toEqual({ kind: 'moving', unit: 'a1', path: [{ x: 2, y: 3 }] })
  })

  it('walks the arrow when it ends on the clicked tile, and the shortest way otherwise', () => {
    const arrow = [{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }]
    const shortest = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }]
    const other = [{ x: 0, y: 0 }, { x: 1, y: 0 }]
    const reachable = new Map([['1,1', shortest], ['1,0', other]])
    expect(walkRoute(arrow, { x: 1, y: 1 }, reachable)).toBe(arrow)
    expect(walkRoute(arrow, { x: 1, y: 0 }, reachable)).toBe(other)
  })

  it('steps along the path every STEP_MS, then opens the menu at once', () => {
    expect(afterWalkStep(walking(0))).toEqual(walking(1))
    expect(walkStepDelay(walking(0))).toBe(STEP_MS)
    expect(afterWalkStep(walking(2))).toEqual({ kind: 'acting', unit: 'a1' })
    expect(walkStepDelay(walking(2))).toBe(0)
  })

  it('draws the walking adventurer on their current step, and everyone else on their tile', () => {
    const walker = testUnit()
    const other = testUnit({ id: 'a2', tile: { x: 5, y: 5 } })
    expect(drawnTile(walking(1), walker)).toEqual({ x: 1, y: 0 })
    expect(drawnTile(walking(1), other)).toEqual({ x: 5, y: 5 })
    expect(isWalking(walking(1), walker)).toBe(true)
    expect(isWalking(walking(1), other)).toBe(false)
  })
})

describe('playsWalk', () => {
  it('plays the walk animation as soon as an adventurer is picked, and while they walk', () => {
    const unit = testUnit()
    expect(playsWalk(startMoving(unit), unit)).toBe(true)
    expect(playsWalk(walking(0), unit)).toBe(true)
    expect(playsWalk({ kind: 'acting', unit: 'a1' }, unit)).toBe(false)
    expect(playsWalk(startMoving(unit), testUnit({ id: 'a2' }))).toBe(false)
  })
})

// The walker's place is looked up in the walk's tiles by its step number. A step the tiles don't
// have (an empty walk, or a step past the end) must still give a tile, or the board can't draw them.
describe('drawnTile with a step the walk does not have', () => {
  it('draws the walker on their own tile', () => {
    const walker = testUnit({ tile: { x: 4, y: 4 } })
    expect(drawnTile({ ...walking(0), path: [] }, walker)).toEqual({ x: 4, y: 4 })
    expect(drawnTile(walking(9), walker)).toEqual({ x: 4, y: 4 })
  })
})
