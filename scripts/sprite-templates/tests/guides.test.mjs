import { describe, expect, it } from 'vitest'
import { enemyGuide, hairGuide, heroGuide } from '../guides.mjs'

/** A grid's width and height. */
const sizeOf = (grid) => ({ width: grid[0].length, height: grid.length })

describe('the guides', () => {
  it('are bigger than the sheets (each sheet pixel is 4 x 4) with room for labels', () => {
    const hero = sizeOf(heroGuide())
    const enemy = sizeOf(enemyGuide())
    expect(hero.width).toBeGreaterThan(192 * 4)
    expect(hero.height).toBeGreaterThan(288 * 4)
    expect(enemy.width).toBeGreaterThan(192 * 4)
    expect(enemy.height).toBeGreaterThan(96 * 4)
  })

  it('have a solid background, so the labels are easy to read', () => {
    expect(heroGuide()[0][0]).not.toBeNull()
    expect(enemyGuide()[0][0]).not.toBeNull()
  })

  it('include a bigger hair guide with a solid background', () => {
    expect(sizeOf(hairGuide()).width).toBeGreaterThan(192 * 4)
    expect(hairGuide()[0][0]).not.toBeNull()
  })
})
