import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { expectedSize, pngSize } from '../../custom-sprites/checkSheet.mjs'
import { fromPng, toPng } from '../../png.mjs'
import { SHEET_COLORS } from '../templates.mjs'
import { tierSheets } from '../../sprites/tierSheets.mjs'
import {
  LABEL_COLOR,
  battleSheetTemplate,
  effectSizeTemplate,
  effectTemplate,
  enemyKindTemplate,
  enemyRowsOf,
  faint,
  hairStyleOf,
  heroLookTemplate,
  templateFiles,
} from '../sheetTemplates.mjs'

const SPRITES_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'public', 'art', 'sprites')
const LAYOUT = JSON.parse(readFileSync(join(SPRITES_DIR, 'layout.json'), 'utf8'))

/** A grid's width and height. */
const sizeOf = (grid) => ({ width: grid[0].length, height: grid.length })

/** The width and height of a template PNG on disk, or null when the file isn't there. */
const sizeOnDisk = (path) => {
  const file = join(SPRITES_DIR, 'templates', path)
  return existsSync(file) ? pngSize(readFileSync(file)) : null
}

// A small layout with a made-up extra row, to show extra rows are read from the layout.
const SMALL_LAYOUT = {
  frame: 48,
  framesPerRow: 4,
  enemyRows: ['idle', 'attack'],
  enemyExtraRows: { skeleton: ['dance', 'bow'] },
  enemies: ['skeleton', 'slime'],
  effects: [{ id: 'arrow', size: 24, frames: 4 }, { id: 'bullet', size: 16, frames: 4 }, { id: 'rock', size: 16, frames: 4 }],
}

describe('enemyRowsOf', () => {
  it('is idle and attack, then any extra rows layout.json lists for that kind', () => {
    expect(enemyRowsOf(SMALL_LAYOUT, 'slime')).toEqual(['idle', 'attack'])
    expect(enemyRowsOf(SMALL_LAYOUT, 'skeleton')).toEqual(['idle', 'attack', 'dance', 'bow'])
  })
})

describe('enemyKindTemplate', () => {
  it('has one 48-pixel row per animation, extra rows included', () => {
    expect(sizeOf(enemyKindTemplate(SMALL_LAYOUT, 'slime', null))).toEqual({ width: 192, height: 96 })
    expect(sizeOf(enemyKindTemplate(SMALL_LAYOUT, 'skeleton', null))).toEqual({ width: 192, height: 192 })
  })

  it('draws the ground line in every row', () => {
    const grid = enemyKindTemplate(SMALL_LAYOUT, 'skeleton', null)
    for (let r = 0; r < 4; r++) expect(grid[r * 48 + 46][10]).toBe(SHEET_COLORS.ground)
  })

  it('draws the placeholder underneath, faint', () => {
    const placeholder = Array.from({ length: 96 }, () => Array(192).fill(null))
    placeholder[40][100] = '#ff0000'
    expect(enemyKindTemplate(SMALL_LAYOUT, 'slime', placeholder)[40][100]).toBe(faint(placeholder)[40][100])
    expect(faint(placeholder)[40][100]).toMatch(/^#ff0000[0-9a-f]{2}$/)
    expect(faint(placeholder)[40][100]).not.toBe('#ff0000ff')
  })

  it('writes a label in the first frame', () => {
    const grid = enemyKindTemplate(SMALL_LAYOUT, 'slime', null)
    const top = grid.slice(0, 20).flatMap((line) => line.slice(0, 48))
    expect(top).toContain(LABEL_COLOR)
  })
})

describe('effect templates', () => {
  it('an effect size template is one row of that many frames of that size', () => {
    expect(sizeOf(effectSizeTemplate(16, 4))).toEqual({ width: 64, height: 16 })
    expect(sizeOf(effectSizeTemplate(48, 4))).toEqual({ width: 192, height: 48 })
  })

  it('an effect template is the size of its own sheet', () => {
    expect(sizeOf(effectTemplate({ id: 'arrow', size: 24, frames: 4 }, null))).toEqual({ width: 96, height: 24 })
  })
})

describe('templateFiles', () => {
  it('names a template for every enemy, every effect and every effect size, plus the hero and plain enemy ones', () => {
    const names = templateFiles(SMALL_LAYOUT).map((file) => file.path)
    expect(names).toEqual(
      expect.arrayContaining([
        'hero-template.png',
        'enemy-template.png',
        'enemies/skeleton.png',
        'enemies/slime.png',
        'effects/arrow.png',
        'effects/bullet.png',
        'effect-16.png',
        'effect-24.png',
      ]),
    )
    expect(names.filter((name) => name === 'effect-16.png')).toHaveLength(1)
  })
})

describe('hero look templates', () => {
  const WITH_LOOKS = { ...SMALL_LAYOUT, heroRows: ['idle', 'walk', 'swing', 'shoot-bow', 'shoot-gun', 'cast'], bodies: ['male-pale'], hair: ['bob-teal', 'bob-pink', 'middle-part-red'], heroArmor: ['plate-armor'] }

  it('takes the style from a hair sheet id (the color is the last word)', () => {
    expect(hairStyleOf('bob-teal')).toBe('bob')
    expect(hairStyleOf('middle-part-red')).toBe('middle-part')
  })

  it('names one template per hero body, per hair style (not per color) and per hero armor, plus the hair template', () => {
    const names = templateFiles(WITH_LOOKS).map((file) => file.path)
    expect(names).toEqual(expect.arrayContaining(['hair-template.png', 'hair-template-guide.png', 'body/male-pale.png', 'hair/bob.png', 'hair/middle-part.png', 'hero-armor/plate-armor.png']))
    expect(names.filter((name) => name.startsWith('hair/'))).toHaveLength(2)
  })

  it('names a template for the troops’ body and every troop armor sheet, at the same path as its sheet', () => {
    const files = templateFiles({ ...WITH_LOOKS, armor: ['plate-armor', 'bandit-jerkin'] })
    const names = files.map((file) => file.path)
    expect(names).toEqual(expect.arrayContaining(['body.png', 'armor/plate-armor.png', 'armor/bandit-jerkin.png']))
    expect(files.find((file) => file.path === 'body.png').placeholder).toBe('body.png')
    expect(files.find((file) => file.path === 'armor/bandit-jerkin.png').placeholder).toBe('armor/bandit-jerkin.png')
  })

  it('names a template for every weapon sheet and every tier sheet (weapons and hero armor in each tier above Copper)', () => {
    const tiered = { ...WITH_LOOKS, weapons: [{ id: 'dagger', row: 'swing', rows: ['idle'] }], tiers: ['gold', 'ruby'], tieredWeapons: ['dagger'], tieredHeroArmor: ['plate-armor'] }
    const names = templateFiles(tiered).map((file) => file.path)
    expect(names).toEqual(
      expect.arrayContaining([
        'weapons/dagger.png',
        'weapons/tiers/dagger@gold.png',
        'weapons/tiers/dagger@ruby.png',
        'hero-armor/tiers/plate-armor@gold.png',
        'hero-armor/tiers/plate-armor@ruby.png',
      ]),
    )
    const ruby = templateFiles(tiered).find((file) => file.path === 'weapons/tiers/dagger@ruby.png')
    expect(ruby.placeholder).toBe('weapons/tiers/dagger@ruby.png')
  })

  it('names a template for every unique hero sheet, at the same path as its sheet, with it faint underneath', () => {
    const files = templateFiles({ ...WITH_LOOKS, unique: ['noelani'] })
    expect(files.find((file) => file.path === 'unique/noelani.png').placeholder).toBe('unique/noelani.png')
  })

  it('is the size of a hero sheet, with a label in the first frame', () => {
    const grid = heroLookTemplate(WITH_LOOKS, ['HAIR'], null)
    expect(sizeOf(grid)).toEqual({ width: 192, height: 288 })
    expect(grid.slice(0, 10).flatMap((line) => line.slice(0, 48))).toContain(LABEL_COLOR)
  })
})

describe('battle sheet templates (a unique hero’s own frame size and rows, like Noelani on her horse)', () => {
  const WITH_MOUNT = { ...SMALL_LAYOUT, battleSheets: { 'noelani-mounted': { frame: 64, rows: ['idle', 'walk', 'shoot'] } } }

  it('is named at the same path as the sheet, with it faint underneath', () => {
    const file = templateFiles(WITH_MOUNT).find((f) => f.path === 'unique/noelani-mounted.png')
    expect(file.placeholder).toBe('unique/noelani-mounted.png')
  })

  it('is the sheet’s own size: 4 of its frames across, one of its rows down', () => {
    expect(sizeOf(battleSheetTemplate(WITH_MOUNT, 'noelani-mounted', null))).toEqual({ width: 256, height: 192 })
  })

  it('draws the ground line two pixels above the bottom of every frame, and labels the rows', () => {
    const grid = battleSheetTemplate(WITH_MOUNT, 'noelani-mounted', null)
    for (let r = 0; r < 3; r++) expect(grid[r * 64 + 62][10]).toBe(SHEET_COLORS.ground)
    expect(grid.slice(0, 10).flatMap((line) => line.slice(0, 64))).toContain(LABEL_COLOR)
  })
})

describe('fromPng', () => {
  it('reads back what toPng wrote', () => {
    const grid = [[null, '#ff000080'], ['#00ff00', null]]
    expect(fromPng(toPng(grid))).toEqual([[null, '#ff000080'], ['#00ff00ff', null]])
  })
})

// These read the real files, so a new enemy or effect without a template (or with a stale size) fails here.
// Fix: node scripts/draw-sprite-templates.mjs (draw-sprite-sheets.mjs runs it too).
describe('the templates on disk', () => {
  it('has a template of the right size for every enemy sheet', () => {
    for (const id of LAYOUT.enemies) expect([id, sizeOnDisk(`enemies/${id}.png`)]).toEqual([id, expectedSize(LAYOUT, `enemies/${id}.png`)])
  })

  it('has a template of the right size for every effect sheet', () => {
    for (const { id } of LAYOUT.effects) expect([id, sizeOnDisk(`effects/${id}.png`)]).toEqual([id, expectedSize(LAYOUT, `effects/${id}.png`)])
  })

  it('has a template for every effect sheet size', () => {
    for (const { size, frames } of LAYOUT.effects) {
      const file = templateFiles(LAYOUT).find((f) => f.effectSize === size && f.frames === frames)
      expect(sizeOnDisk(file.path)).toEqual({ width: size * frames, height: size })
    }
  })

  it('has a hero template with every hero row, and every weapon row is a hero row', () => {
    expect(sizeOnDisk('hero-template.png')).toEqual({ width: 192, height: 48 * LAYOUT.heroRows.length })
    for (const weapon of LAYOUT.weapons) for (const row of weapon.rows) expect(LAYOUT.heroRows).toContain(row)
  })

  it('has a template of the right size for every hero body, every hair style and every hero armor sheet', () => {
    const heroSize = { width: 192, height: 48 * LAYOUT.heroRows.length }
    for (const id of LAYOUT.bodies) expect([id, sizeOnDisk(`body/${id}.png`)]).toEqual([id, heroSize])
    for (const style of new Set(LAYOUT.hair.map(hairStyleOf))) expect([style, sizeOnDisk(`hair/${style}.png`)]).toEqual([style, heroSize])
    for (const id of LAYOUT.heroArmor) expect([id, sizeOnDisk(`hero-armor/${id}.png`)]).toEqual([id, heroSize])
    expect(sizeOnDisk('hair-template.png')).toEqual(heroSize)
  })

  it('has a template of the right size for the troops’ body and every troop armor sheet', () => {
    const heroSize = { width: 192, height: 48 * LAYOUT.heroRows.length }
    expect(sizeOnDisk('body.png')).toEqual(heroSize)
    for (const id of LAYOUT.armor) expect([id, sizeOnDisk(`armor/${id}.png`)]).toEqual([id, heroSize])
  })

  it('has a template of the right size for every unique hero battle sheet', () => {
    for (const id of Object.keys(LAYOUT.battleSheets ?? {})) expect([id, sizeOnDisk(`unique/${id}.png`)]).toEqual([id, expectedSize(LAYOUT, `unique/${id}.png`)])
  })

  it('has a template of the right size for every weapon sheet and every tier sheet', () => {
    const heroSize = { width: 192, height: 48 * LAYOUT.heroRows.length }
    for (const { id } of LAYOUT.weapons) expect([id, sizeOnDisk(`weapons/${id}.png`)]).toEqual([id, heroSize])
    expect(tierSheets(LAYOUT).length).toBeGreaterThan(0)
    for (const { path } of tierSheets(LAYOUT)) expect([path, sizeOnDisk(path)]).toEqual([path, heroSize])
  })

  it('has a template of the right size for every unique hero sheet', () => {
    const heroSize = { width: 192, height: 48 * LAYOUT.heroRows.length }
    expect(LAYOUT.unique.length).toBeGreaterThan(0)
    for (const id of LAYOUT.unique) expect([id, sizeOnDisk(`unique/${id}.png`)]).toEqual([id, heroSize])
  })

  it('has the plain enemy template at the plain enemy size', () => {
    expect(sizeOnDisk('enemy-template.png')).toEqual({ width: 192, height: 48 * LAYOUT.enemyRows.length })
  })
})
