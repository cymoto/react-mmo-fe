import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { fromPng } from '../../png.mjs'
import { POSES, joints } from '../frame.mjs'
import { HAIR_COLORS, HAIR_STYLES, HERO_GENDERS, SKIN_TONES, hairId, heroBodyId } from '../heroLooks.mjs'
import { tierSheets } from '../tierSheets.mjs'

// These read the real sheets in public/art/sprites/, drawn by scripts/draw-sprite-sheets.mjs.
// If one fails after a change to the looks, run that script again.
const SPRITES_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'public', 'art', 'sprites')
const LAYOUT = JSON.parse(readFileSync(join(SPRITES_DIR, 'layout.json'), 'utf8'))
const FRAME = LAYOUT.frame

/** A sheet as a grid of colours (null = see-through), or null if the file isn't there. */
const sheet = (path) => {
  const file = join(SPRITES_DIR, path)
  return existsSync(file) ? fromPng(readFileSync(file)) : null
}

/** True if frame `c` of row `r` has any pixel drawn. */
const frameHasPixels = (grid, r, c) => {
  for (let y = 0; y < FRAME; y++) for (let x = 0; x < FRAME; x++) if (grid[r * FRAME + y][c * FRAME + x]) return true
  return false
}

/** Checks a hero sheet is 4 frames across, one row per hero row, and has something drawn in every frame. */
const expectWholeHeroSheet = (path) => {
  const grid = sheet(path)
  expect(grid, `${path} is missing`).not.toBeNull()
  expect([path, grid[0].length, grid.length]).toEqual([path, FRAME * LAYOUT.framesPerRow, FRAME * LAYOUT.heroRows.length])
  LAYOUT.heroRows.forEach((_, r) => {
    for (let c = 0; c < LAYOUT.framesPerRow; c++) expect([path, r, c, frameHasPixels(grid, r, c)]).toEqual([path, r, c, true])
  })
}

const bodyIds = HERO_GENDERS.flatMap((gender) => Object.keys(SKIN_TONES).map((skin) => heroBodyId(gender, skin)))
const hairIds = Object.keys(HAIR_STYLES).flatMap((style) => Object.keys(HAIR_COLORS).map((color) => hairId(style, color)))

describe('the hero look sheets on disk', () => {
  it('lists every body and hair sheet in layout.json', () => {
    expect(LAYOUT.bodies).toEqual(bodyIds)
    expect(LAYOUT.hair).toEqual(hairIds)
  })

  // One test per folder, looping its sheets: a failure names the sheet (the path is in every check).
  it('has a whole sheet for every body', () => bodyIds.forEach((id) => expectWholeHeroSheet(`body/${id}.png`)))
  it('has a whole sheet for every hair', () => hairIds.forEach((id) => expectWholeHeroSheet(`hair/${id}.png`)))
  it('has a whole sheet for every hero armor', () => LAYOUT.heroArmor.forEach((id) => expectWholeHeroSheet(`hero-armor/${id}.png`)))

  it('has a whole sheet for every unique hero (Noelani included)', () => {
    expect(LAYOUT.unique).toContain('noelani')
    LAYOUT.unique.forEach((id) => expectWholeHeroSheet(`unique/${id}.png`))
  })

  it('lists the head joint of every frame, for custom hair', () => {
    LAYOUT.heroRows.forEach((row) => expect(LAYOUT.heads[row]).toEqual(POSES[row].map((pose) => joints(pose).head)))
  })
})

// Gear tiers: every tiered weapon and hero armor has a sheet in each tier above Copper (scripts/sprites/tierSheets.mjs).
describe('the tier sheets on disk', () => {
  const sheets = tierSheets(LAYOUT)
  const heroArmorSheets = sheets.filter((each) => each.folder === 'hero-armor')

  it('lists every tier above Copper, every weapon but the Copper-only club, and every hero armor', () => {
    expect(LAYOUT.tiers).toHaveLength(18)
    expect(LAYOUT.tiers).not.toContain('copper')
    expect(LAYOUT.tieredWeapons).toEqual(LAYOUT.weapons.map((weapon) => weapon.id).filter((id) => !id.includes('club')))
    expect(LAYOUT.tieredHeroArmor).toEqual(LAYOUT.heroArmor)
  })

  it('has a whole sheet for every hero armor in every tier', () => heroArmorSheets.forEach((each) => expectWholeHeroSheet(each.path)), 60_000)

  // Reading a few hundred sheets takes a while, so this one test gets a longer time limit.
  it('makes every tier sheet the size of a hero sheet, and different from its Copper sheet', () => {
    /** Each Copper sheet as text, read once and kept, since every tier of an item compares with it. */
    const copperSheets = new Map()
    const copperSheet = (path) => {
      if (!copperSheets.has(path)) copperSheets.set(path, JSON.stringify(sheet(path)))
      return copperSheets.get(path)
    }
    for (const { path, folder, base } of sheets) {
      const grid = sheet(path)
      expect(grid, `${path} is missing`).not.toBeNull()
      expect([path, grid[0].length, grid.length]).toEqual([path, FRAME * LAYOUT.framesPerRow, FRAME * LAYOUT.heroRows.length])
      expect(JSON.stringify(grid), `${path} is the same as its Copper sheet`).not.toEqual(copperSheet(`${folder}/${base}.png`))
    }
  }, 60_000)
})

describe('the hair follows the head and leaves the face clear', () => {
  it.each(Object.keys(HAIR_STYLES))('%s hair covers the top of the head and never the eye, in every frame', (style) => {
    const grid = sheet(`hair/${hairId(style, 'black')}.png`)
    LAYOUT.heroRows.forEach((row, r) =>
      POSES[row].forEach((pose, c) => {
        const [x, y] = joints(pose).head
        const at = (dx, dy) => grid[r * FRAME + y + dy][c * FRAME + x + dx]
        // The top of the head, 7 pixels above the middle, is under hair.
        expect([style, row, c, Boolean(at(0, -7))]).toEqual([style, row, c, true])
        // The eye (5 and 6 pixels right of the middle, 1 and 2 down) shows through.
        for (const [dx, dy] of [[5, 1], [6, 1], [5, 2], [6, 2]]) expect([style, row, c, at(dx, dy)]).toEqual([style, row, c, null])
      }),
    )
  })
})

describe('hero armor leaves the face clear, troop armor still covers it', () => {
  it.each(LAYOUT.heroArmor)('the %s hero sheet draws nothing over the eye, the troop sheet does', (id) => {
    const open = sheet(`hero-armor/${id}.png`)
    const covered = sheet(`armor/${id}.png`)
    const [x, y] = joints(POSES.idle[0]).head
    expect(open[y + 1][x + 5]).toBeNull()
    expect(covered[y + 1][x + 5]).not.toBeNull()
  })
})
