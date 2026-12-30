import { describe, expect, it } from 'vitest'
import { checkBackground } from '../checkBackground.mjs'

// The screens that have a background, like the drawn ones in public/art/backgrounds/<name>.svg.
const SCREENS = ['home', 'inn', 'magic-academy']

/** Just enough of a PNG for its header: the signature, then the IHDR chunk with width and height. */
const fakePng = (width, height) => {
  const bytes = Buffer.alloc(33)
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(bytes, 0)
  bytes.writeUInt32BE(13, 8)
  bytes.write('IHDR', 12, 'ascii')
  bytes.writeUInt32BE(width, 16)
  bytes.writeUInt32BE(height, 20)
  bytes[25] = 6
  return bytes
}

describe('checkBackground', () => {
  it('passes a 16:9 PNG named after a screen', () => {
    expect(checkBackground(SCREENS, 'inn.png', fakePng(96, 54))).toEqual({ file: 'inn.png', problems: [] })
    expect(checkBackground(SCREENS, 'magic-academy.png', fakePng(384, 216)).problems).toEqual([])
  })

  it('names the screens when the name matches none', () => {
    expect(checkBackground(SCREENS, 'Inn.png', fakePng(96, 54)).problems).toEqual(['is not the name of a screen. Known backgrounds: home.png, inn.png, magic-academy.png'])
  })

  it('says so when the picture is not 16:9', () => {
    expect(checkBackground(SCREENS, 'home.png', fakePng(100, 100)).problems).toEqual(['is 100 x 100 pixels, but should be 16:9 wide (like 96 x 54 or 384 x 216)'])
  })

  it('says so when the file is not a PNG', () => {
    expect(checkBackground(SCREENS, 'home.png', Buffer.from('a JPG renamed to .png, or any other file')).problems).toEqual(['is not a PNG file'])
  })
})
