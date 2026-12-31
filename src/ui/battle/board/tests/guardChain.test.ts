import { describe, expect, it } from 'vitest'
import { chainLinks, pairKey, waistPoint } from '../guardChain'

describe('the Bodyguard chain links', () => {
  it('runs between the two waist points, evenly spaced, every other link side-on', () => {
    const links = chainLinks({ x: 1, y: 1 }, { x: 2, y: 1 }, 4)
    expect(links.map((link) => link.x)).toEqual([1.625, 1.875, 2.125, 2.375])
    expect(links.every((link) => link.y === waistPoint({ x: 1, y: 1 }).y && link.angle === 0)).toBe(true)
    expect(links.map((link) => link.sideOn)).toEqual([false, true, false, true])
  })

  it('turns to point along the chain when the ally stands below', () => {
    expect(chainLinks({ x: 1, y: 1 }, { x: 1, y: 2 })[0].angle).toBe(90)
  })

  it('names each pair', () => {
    expect(pairKey('pen', 'bran')).toBe('pen>bran')
  })
})
