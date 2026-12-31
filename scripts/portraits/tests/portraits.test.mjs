import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { pngSize } from '../../custom-sprites/checkSheet.mjs'
import { checkPortrait, idleFrame, portraitFromSheet, portraitTemplate, PORTRAIT_SCALE, PORTRAIT_SIZE, scaleUp, SPRITE_CROP } from '../portraitRules.mjs'

const ART_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'public', 'art')

/** A grid's width and height. */
const sizeOf = (grid) => ({ width: grid[0].length, height: grid.length })

/** Just enough of an RGBA (colour type 6) or RGB (2) PNG header for the checks. */
const fakePng = (width, height, colorType = 6) => {
  const bytes = Buffer.alloc(33)
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(bytes, 0)
  bytes.writeUInt32BE(13, 8)
  bytes.write('IHDR', 12, 'ascii')
  bytes.writeUInt32BE(width, 16)
  bytes.writeUInt32BE(height, 20)
  bytes[24] = 8
  bytes[25] = colorType
  return bytes
}

describe('dialogue portraits', () => {
  it('are 96 x 144: the sprite’s 32 x 48 idle frame, 3 times bigger', () => {
    expect(SPRITE_CROP).toEqual({ x: 8, y: 0, width: 32, height: 48 })
    expect(PORTRAIT_SCALE).toBe(3)
    expect(PORTRAIT_SIZE).toEqual({ width: 96, height: 144 })
  })

  it('scaleUp makes every pixel a square block of the same colour (nearest neighbour)', () => {
    const grid = [
      ['#a', null],
      [null, '#b'],
    ]
    expect(scaleUp(grid, 2)).toEqual([
      ['#a', '#a', null, null],
      ['#a', '#a', null, null],
      [null, null, '#b', '#b'],
      [null, null, '#b', '#b'],
    ])
  })

  it('idleFrame cuts the middle 32 x 48 of the sheet’s first frame (top left)', () => {
    // A 96 x 96 sheet (2 x 2 frames) where each pixel's colour says where it is.
    const sheet = Array.from({ length: 96 }, (_, y) => Array.from({ length: 96 }, (_, x) => `${x},${y}`))
    const frame = idleFrame(sheet)
    expect(sizeOf(frame)).toEqual({ width: 32, height: 48 })
    expect(frame[0][0]).toBe('8,0')
    expect(frame[47][31]).toBe('39,47')
  })

  it('portraitFromSheet is that idle frame scaled up to the portrait size', () => {
    const sheet = Array.from({ length: 48 }, (_, y) => Array.from({ length: 48 }, (_, x) => `${x},${y}`))
    const portrait = portraitFromSheet(sheet)
    expect(sizeOf(portrait)).toEqual(PORTRAIT_SIZE)
    expect(portrait[0][0]).toBe('8,0')
    expect(portrait[2][2]).toBe('8,0')
    expect(portrait[3][3]).toBe('9,1')
  })

  it('a hand-drawn one must be named after a drawn one, the right size, and see-through', () => {
    const names = ['noelani']
    expect(checkPortrait(names, 'noelani.png', fakePng(96, 144)).problems).toEqual([])
    expect(checkPortrait(names, 'noelani.png', fakePng(96, 128)).problems[0]).toMatch(/should be 96 x 144/)
    expect(checkPortrait(names, 'noelani.png', fakePng(96, 144, 2)).problems[0]).toMatch(/see-through/)
    expect(checkPortrait(names, 'noelan.png', fakePng(96, 144)).problems).toEqual(['is not the name of a portrait. Known portraits: noelani.png'])
  })

  it('a template is the portrait size, with the drawn portrait faint underneath when there is one', () => {
    const blank = portraitTemplate(['NOELANI'], null)
    expect(sizeOf(blank)).toEqual(PORTRAIT_SIZE)
    const under = Array.from({ length: 144 }, () => Array(96).fill('#ff0000ff'))
    expect(portraitTemplate(['NOELANI'], under)[64][20]).toBe('#ff000048')
  })
})

// These read the real files, drawn by scripts/draw-portrait-art.mjs (draw-sprite-sheets.mjs runs it too).
describe('the portraits on disk', () => {
  it('has Noelani’s portrait and its template, both 96 x 144', () => {
    for (const path of ['portraits/noelani.png', 'portraits/templates/noelani.png', 'portraits/templates/portrait-template.png']) {
      const file = join(ART_DIR, path)
      expect([path, existsSync(file) && pngSize(readFileSync(file))]).toEqual([path, PORTRAIT_SIZE])
    }
  })
})
