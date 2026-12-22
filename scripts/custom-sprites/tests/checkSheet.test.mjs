import { describe, expect, it } from 'vitest'
import { checkSheet, expectedSize, knownSheets, pngSize } from '../checkSheet.mjs'

// A small layout like public/art/sprites/layout.json (weapons are listed with their attack row).
const LAYOUT = {
  frame: 48,
  framesPerRow: 4,
  heroRows: ['idle', 'walk', 'swing', 'shoot', 'cast'],
  enemyRows: ['idle', 'attack'],
  armor: ['plate-armor'],
  weapons: [{ id: 'short-sword', row: 'swing' }],
  enemies: ['skeleton'],
}

/** Just enough of a PNG for its header: the 8-byte signature, then the IHDR chunk with width and height. */
function fakePng(width, height) {
  const bytes = Buffer.alloc(33)
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(bytes, 0)
  bytes.writeUInt32BE(13, 8) // the IHDR chunk's length
  bytes.write('IHDR', 12, 'ascii')
  bytes.writeUInt32BE(width, 16)
  bytes.writeUInt32BE(height, 20)
  return bytes
}

describe('pngSize', () => {
  it('reads the width and height from the header', () => {
    expect(pngSize(fakePng(192, 240))).toEqual({ width: 192, height: 240 })
  })

  it('gives null for a file that is not a PNG', () => {
    expect(pngSize(Buffer.from('GIF89a and some more bytes to be long enough'))).toBeNull()
  })
})

describe('knownSheets', () => {
  it('lists every sheet the layout has, as paths inside the sprites folder', () => {
    expect([...knownSheets(LAYOUT)].sort()).toEqual(['armor/plate-armor.png', 'body.png', 'enemies/skeleton.png', 'weapons/short-sword.png'])
  })
})

describe('expectedSize', () => {
  it('is 5 rows tall for the body, armor and weapons', () => {
    expect(expectedSize(LAYOUT, 'body.png')).toEqual({ width: 192, height: 240 })
    expect(expectedSize(LAYOUT, 'weapons/short-sword.png')).toEqual({ width: 192, height: 240 })
  })

  it('is 2 rows tall for enemies', () => {
    expect(expectedSize(LAYOUT, 'enemies/skeleton.png')).toEqual({ width: 192, height: 96 })
  })
})

describe('checkSheet', () => {
  it('passes a known sheet of the right size', () => {
    expect(checkSheet(LAYOUT, 'armor/plate-armor.png', fakePng(192, 240))).toEqual({ file: 'armor/plate-armor.png', problems: [] })
  })

  it('says what size it should be when the size is wrong', () => {
    const { problems } = checkSheet(LAYOUT, 'enemies/skeleton.png', fakePng(192, 240))
    expect(problems).toEqual(['is 192 x 240 pixels, but should be 192 x 96 (4 frames of 48 across, 2 rows down: idle, attack)'])
  })

  it('names the known ids when the name matches no sheet', () => {
    const { problems } = checkSheet(LAYOUT, 'armor/plate.png', fakePng(192, 240))
    expect(problems).toEqual(['is not the name of a sheet. Known armor sheets: plate-armor.png'])
  })

  it('says so when a file is in a folder that holds no sheets', () => {
    const { problems } = checkSheet(LAYOUT, 'shields/round.png', fakePng(192, 240))
    expect(problems[0]).toMatch(/is not the name of a sheet. Sheets go in custom\/ \(body\.png\) or custom\/armor\/, custom\/weapons\/, custom\/enemies\//)
  })

  it('says so when the file is not a PNG', () => {
    const { problems } = checkSheet(LAYOUT, 'body.png', Buffer.from('not a picture at all, just words'))
    expect(problems).toEqual(['is not a PNG file'])
  })
})
