import { describe, expect, it } from 'vitest'
import { pngInSvg, svgSize, swapProblem } from '../pngToSvg.mjs'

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

const SHIP_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 72" shape-rendering="crispEdges"><rect x="1" y="1" width="1" height="1" fill="#000"/></svg>'

describe('svgSize', () => {
  it('reads the size of a picture from its viewBox', () => {
    expect(svgSize(SHIP_SVG)).toEqual({ width: 48, height: 72 })
  })

  it('is null for text with no viewBox', () => {
    expect(svgSize('<svg></svg>')).toBeNull()
  })
})

describe('swapProblem', () => {
  it('is null when the PNG is exactly the size of the picture it replaces', () => {
    expect(swapProblem(fakePng(48, 72), SHIP_SVG)).toBeNull()
  })

  it('says what size it should be when it is not', () => {
    expect(swapProblem(fakePng(96, 144), SHIP_SVG)).toBe('Your PNG is 96 x 144 pixels, but the picture it replaces is 48 x 72. Export it at 48 x 72 (100% scale).')
  })

  it('says so when the file is not a PNG', () => {
    expect(swapProblem(Buffer.from('not a picture, just some words here'), SHIP_SVG)).toBe('Your file is not a PNG. Export it as a PNG (renaming a JPG to .png does not count).')
  })
})

describe('pngInSvg', () => {
  it('wraps the PNG in an SVG of the same size, with hard pixel edges', () => {
    const png = fakePng(48, 72)
    const svg = pngInSvg(png)
    expect(svgSize(svg)).toEqual({ width: 48, height: 72 })
    expect(svg).toContain(`href="data:image/png;base64,${png.toString('base64')}"`)
    expect(svg).toContain('image-rendering:pixelated')
  })
})
