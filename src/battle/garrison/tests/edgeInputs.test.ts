/**
 * Edge inputs for the garrison fights' list helpers: an empty ring or pool,
 * a count of 0 or more than there is room for, and dice that roll as high as they can.
 *
 * Why: these pick items with a computed index (`ring[Math.floor(...)]`,
 * `pool[index % pool.length]`). With an empty list, `% 0` is NaN and the
 * lookup gives `undefined`, which breaks later far from here. These check
 * every index stays inside its list.
 */
import { describe, expect, it } from 'vitest'
import { edgeRing, shuffled, spreadAlong } from '../mapTiles'
import { fightLineup } from '../fightLineup'
import { fixedDice } from '../../tests/testDice'

const ring = edgeRing({ cols: 5, rows: 5, walls: [], lakes: [], forests: [] })

describe('spreadAlong with edge inputs', () => {
  it('gives nothing for an empty ring, or for 0, a negative or a NaN count', () => {
    expect(spreadAlong([], 3, fixedDice(0.5))).toEqual([])
    for (const count of [0, -1, Number.NaN]) expect(spreadAlong(ring, count, fixedDice(0.5))).toEqual([])
  })

  it('takes every ring tile once when asked for more than the ring holds, even with the highest roll', () => {
    const spread = spreadAlong(ring, ring.length + 5, fixedDice(0.999999))
    expect(spread).toHaveLength(ring.length)
    expect(spread.every((tile) => tile !== undefined)).toBe(true)
    expect(new Set(spread.map((tile) => `${tile.x},${tile.y}`)).size).toBe(ring.length)
  })

  it('never reads past the ring with the highest roll and a fractional gap', () => {
    const spread = spreadAlong(ring, 3, fixedDice(0.999999))
    expect(spread.every((tile) => tile !== undefined)).toBe(true)
  })
})

describe('shuffled with edge inputs', () => {
  it('keeps an empty list and a one-item list as they are', () => {
    expect(shuffled([], fixedDice(0.5))).toEqual([])
    expect(shuffled(['only'], fixedDice(0.999999))).toEqual(['only'])
  })
})

describe('fightLineup with edge inputs', () => {
  it('brings no enemies, not a list of empty ones, when the pool is empty', () => {
    expect(fightLineup([], 3)).toEqual([])
  })

  it('brings no enemies for a scale of 0, and the usual number for a NaN strength', () => {
    expect(fightLineup(['bandit'], 3, 0)).toEqual([])
    expect(fightLineup(['bandit'], Number.NaN)).toEqual(fightLineup(['bandit'], 1))
  })
})
