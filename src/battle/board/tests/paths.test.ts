import { describe, expect, it } from 'vitest'
import { findReachable, nextArrowPath, stepsToEverywhere } from '../paths'

const open = { cols: 8, rows: 6, walls: [], lakes: [], forests: [] }
const walled = { cols: 8, rows: 6, walls: [{ x: 1, y: 0 }, { x: 1, y: 1 }], lakes: [], forests: [] }

describe('findReachable', () => {
  it('reaches every tile within the move range, with the shortest path to each', () => {
    const reach = findReachable(open, { x: 0, y: 0 }, 2, () => false)
    expect(reach.get('2,0')).toEqual([
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 2, y: 0 },
    ])
    expect(reach.has('3,0')).toBe(false)
    // The start counts too: staying put is a move of 0 tiles.
    expect(reach.get('0,0')).toEqual([{ x: 0, y: 0 }])
  })

  it('goes around walls', () => {
    const reach = findReachable(walled, { x: 0, y: 0 }, 6, () => false)
    expect(reach.has('1,0')).toBe(false)
    // Down, across under the wall, and back up: 6 steps, so 7 tiles with the start.
    expect(reach.get('2,0')?.length).toBe(7)
  })

  it('never walks through a blocked tile', () => {
    const blocked = (tile: { x: number; y: number }) => tile.x === 1
    const reach = findReachable(open, { x: 0, y: 0 }, 3, blocked)
    expect([...reach.keys()].every((key) => key.startsWith('0,'))).toBe(true)
  })
})

describe('stepsToEverywhere', () => {
  it('counts the steps from one tile to every other, around walls', () => {
    const steps = stepsToEverywhere(walled, { x: 0, y: 0 })
    expect(steps.get('0,1')).toBe(1)
    expect(steps.get('2,0')).toBe(6)
    expect(steps.has('1,0')).toBe(false)
  })
})

describe('nextArrowPath', () => {
  const reach = findReachable(open, { x: 0, y: 0 }, 3, () => false)
  const start = [{ x: 0, y: 0 }]

  it('grows by one tile when the mouse moves to the next tile', () => {
    expect(nextArrowPath(start, { x: 0, y: 1 }, reach, 3)).toEqual([
      { x: 0, y: 0 },
      { x: 0, y: 1 },
    ])
  })

  it('shrinks back when the mouse goes back over the arrow', () => {
    const path = [
      { x: 0, y: 0 },
      { x: 0, y: 1 },
      { x: 1, y: 1 },
    ]
    expect(nextArrowPath(path, { x: 0, y: 1 }, reach, 3)).toEqual(path.slice(0, 2))
  })

  it('takes the shortest route when the arrow would get longer than the move range', () => {
    const path = [
      { x: 0, y: 0 },
      { x: 0, y: 1 },
      { x: 1, y: 1 },
      { x: 1, y: 0 },
    ]
    expect(nextArrowPath(path, { x: 2, y: 0 }, reach, 3)).toEqual(reach.get('2,0'))
  })

  it('takes the shortest route when the mouse jumps to a tile that is not next to the arrow', () => {
    expect(nextArrowPath(start, { x: 2, y: 1 }, reach, 3)).toEqual(reach.get('2,1'))
  })

  it('stays the same when the mouse is over a tile out of reach', () => {
    expect(nextArrowPath(start, { x: 7, y: 5 }, reach, 3)).toBe(start)
  })

  it('only grows when canStep allows the next tile, otherwise takes the shortest route', () => {
    // A rule that never lets the arrow grow: it falls back to the shortest route.
    const path = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
    ]
    const neverGrow = () => false
    expect(nextArrowPath(path, { x: 0, y: 1 }, reach, 3, neverGrow)).toEqual(reach.get('0,1'))
    // canStep is asked about the arrow so far and the tile the mouse is on.
    const asked: unknown[] = []
    const alwaysGrow = (current: unknown, next: unknown) => (asked.push([current, next]), true)
    expect(nextArrowPath(path, { x: 0, y: 1 }, reach, 3, alwaysGrow)).toEqual([...path, { x: 0, y: 1 }])
    expect(asked).toEqual([[path, { x: 0, y: 1 }]])
  })
})
