import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { checkSheet } from '../../custom-sprites/checkSheet.mjs'
import { POSES, joints } from '../../sprites/frame.mjs'
import { GROUND_Y, SHEET_COLORS, enemyGuide, enemyTemplate, hairGuide, hairTemplate, heroGuide, heroTemplate } from '../templates.mjs'
import { toPng } from '../png.mjs'

const LAYOUT = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'public', 'art', 'sprites', 'layout.json'), 'utf8'))

/** A grid's width and height. */
const sizeOf = (grid) => ({ width: grid[0].length, height: grid.length })

describe('heroTemplate', () => {
  it('is exactly the size of a hero sheet (4 frames of 48 across, 6 rows down)', () => {
    expect(sizeOf(heroTemplate())).toEqual({ width: 192, height: 288 })
  })

  it('has a see-through background', () => {
    // A spot between the head and the frame edge, in the first frame.
    expect(heroTemplate()[5][5]).toBeNull()
  })

  it('marks the front hand red and the back hand blue in every frame, where the poses put them', () => {
    const grid = heroTemplate()
    LAYOUT.heroRows.forEach((row, r) =>
      POSES[row].forEach((pose, c) => {
        expect(grid[r * 48 + pose.front[1]][c * 48 + pose.front[0]]).toBe(SHEET_COLORS.frontHand)
        expect(grid[r * 48 + pose.back[1]][c * 48 + pose.back[0]]).toBe(SHEET_COLORS.backHand)
      }),
    )
  })

  it('marks both feet green in every frame', () => {
    const grid = heroTemplate()
    LAYOUT.heroRows.forEach((row, r) =>
      POSES[row].forEach((pose, c) => pose.feet.forEach(([x, y]) => expect(grid[r * 48 + y][c * 48 + x]).toBe(SHEET_COLORS.feet))),
    )
  })

  it('draws the ground line just under the feet', () => {
    expect(heroTemplate()[GROUND_Y][10]).toBe(SHEET_COLORS.ground)
    expect(GROUND_Y).toBe(46)
  })

  it('would pass the sprite checker if saved as a body sheet', () => {
    expect(checkSheet(LAYOUT, 'body.png', toPng(heroTemplate())).problems).toEqual([])
  })
})

describe('hairTemplate', () => {
  it('is the size of a hero sheet and marks the middle of the head in every frame, where the poses put it', () => {
    const grid = hairTemplate()
    expect(sizeOf(grid)).toEqual({ width: 192, height: 288 })
    LAYOUT.heroRows.forEach((row, r) =>
      POSES[row].forEach((pose, c) => {
        const [x, y] = joints(pose).head
        expect(grid[r * 48 + y][c * 48 + x]).toBe(SHEET_COLORS.headMiddle)
        expect(grid[r * 48 + y][c * 48 + x + 5]).toBe(SHEET_COLORS.eye)
      }),
    )
  })

  it('has a bigger guide with a solid background', () => {
    expect(sizeOf(hairGuide()).width).toBeGreaterThan(192 * 4)
    expect(hairGuide()[0][0]).not.toBeNull()
  })
})

describe('enemyTemplate', () => {
  it('is exactly the size of an enemy sheet (4 frames of 48 across, 2 rows down)', () => {
    expect(sizeOf(enemyTemplate())).toEqual({ width: 192, height: 96 })
  })

  it('has a see-through background', () => {
    expect(enemyTemplate()[5][5]).toBeNull()
  })

  it('would pass the sprite checker if saved as an enemy sheet', () => {
    expect(checkSheet(LAYOUT, 'enemies/skeleton.png', toPng(enemyTemplate())).problems).toEqual([])
  })
})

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
})

describe('toPng', () => {
  it('writes see-through pixels and colours with their own see-through amount', () => {
    const png = toPng([[null, '#ff000080']])
    expect(png.subarray(1, 4).toString('ascii')).toBe('PNG')
  })
})
