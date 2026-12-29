/**
 * Edge inputs for the board helpers: empty and one-tile paths, a move range
 * of 0 (or not a number), and a line of sight from a tile to itself.
 *
 * Why: an empty list read at its last item gives `undefined`, and the next
 * `.x` on it throws, which blanks the whole page (that's how the ship-sailing
 * black screen happened). These check the helpers answer something sensible instead.
 */
import { describe, expect, it } from 'vitest'
import { findReachable, nextArrowPath } from '../paths'
import { hasLineOfSight, neighbors } from '../../grid'
import { moveTargets } from '../../battleState'
import { makeTestBattle } from '../../tests/testBattle'
import { makeTestUnit } from '../../tests/testUnit'

const open = { cols: 8, rows: 6, walls: [], lakes: [], forests: [] }

describe('findReachable with edge move ranges', () => {
  it('reaches only the start with a move range of 0, below 0, or not a number', () => {
    for (const range of [0, -2, Number.NaN]) {
      const reach = findReachable(open, { x: 3, y: 3 }, range, () => false)
      expect([...reach.keys()]).toEqual(['3,3'])
    }
  })
})

describe('nextArrowPath with short arrows', () => {
  const reach = findReachable(open, { x: 0, y: 0 }, 3, () => false)

  it('starts a fresh arrow (the shortest route) when the arrow so far is empty, instead of breaking', () => {
    expect(nextArrowPath([], { x: 1, y: 0 }, reach, 3)).toEqual([
      { x: 0, y: 0 },
      { x: 1, y: 0 },
    ])
  })

  it('grows a one-tile arrow (just where the unit stands) by one step', () => {
    expect(nextArrowPath([{ x: 0, y: 0 }], { x: 0, y: 1 }, reach, 3)).toEqual([
      { x: 0, y: 0 },
      { x: 0, y: 1 },
    ])
  })

  it('with a move range of 0 only the start can be pointed at', () => {
    const still = findReachable(open, { x: 0, y: 0 }, 0, () => false)
    expect(nextArrowPath([{ x: 0, y: 0 }], { x: 1, y: 0 }, still, 0)).toEqual([{ x: 0, y: 0 }])
  })
})

describe('grid helpers on tiny maps and the same tile', () => {
  it('a tile can always see itself', () => {
    expect(hasLineOfSight(open, { x: 2, y: 2 }, { x: 2, y: 2 })).toBe(true)
  })

  it('a 1 by 1 map has no neighbours', () => {
    expect(neighbors({ cols: 1, rows: 1, walls: [], lakes: [], forests: [] }, { x: 0, y: 0 })).toEqual([])
  })
})

describe('moveTargets when two units share a tile (an older save, or a bug elsewhere)', () => {
  it('still lets the unit stand still, so the enemy AI always has a walk to pick from', () => {
    const skeleton = makeTestUnit({ id: 'e1', side: 'enemy', tile: { x: 4, y: 3 } })
    const other = makeTestUnit({ id: 'e2', side: 'enemy', tile: { x: 4, y: 3 } })
    // The other one is listed first, so a tile lookup finds it before the skeleton.
    const reach = moveTargets(makeTestBattle([other, skeleton]), skeleton, 2)
    expect(reach.get('4,3')).toEqual([{ x: 4, y: 3 }])
  })
})
