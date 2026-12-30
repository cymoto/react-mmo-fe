import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { pngSize } from '../../custom-sprites/checkSheet.mjs'
import { checkPortrait, portraitTemplate, PORTRAIT_SIZE } from '../portraitRules.mjs'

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
  it('are 96 x 128', () => {
    expect(PORTRAIT_SIZE).toEqual({ width: 96, height: 128 })
  })

  it('a hand-drawn one must be named after a drawn one, the right size, and see-through', () => {
    const names = ['noelani']
    expect(checkPortrait(names, 'noelani.png', fakePng(96, 128)).problems).toEqual([])
    expect(checkPortrait(names, 'noelani.png', fakePng(192, 256)).problems[0]).toMatch(/should be 96 x 128/)
    expect(checkPortrait(names, 'noelani.png', fakePng(96, 128, 2)).problems[0]).toMatch(/see-through/)
    expect(checkPortrait(names, 'noelan.png', fakePng(96, 128)).problems).toEqual(['is not the name of a portrait. Known portraits: noelani.png'])
  })

  it('a template is the portrait size, with the drawn portrait faint underneath when there is one', () => {
    const blank = portraitTemplate(['NOELANI'], null)
    expect(sizeOf(blank)).toEqual(PORTRAIT_SIZE)
    const under = Array.from({ length: 128 }, () => Array(96).fill('#ff0000ff'))
    expect(portraitTemplate(['NOELANI'], under)[64][20]).toBe('#ff000048')
  })
})

// These read the real files, drawn by scripts/draw-portrait-art.mjs (draw-sprite-sheets.mjs runs it too).
describe('the portraits on disk', () => {
  it('has Noelani’s portrait and its template, both 96 x 128', () => {
    for (const path of ['portraits/noelani.png', 'portraits/templates/noelani.png', 'portraits/templates/portrait-template.png']) {
      const file = join(ART_DIR, path)
      expect([path, existsSync(file) && pngSize(readFileSync(file))]).toEqual([path, PORTRAIT_SIZE])
    }
  })
})
