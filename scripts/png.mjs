/**
 * Turns a grid of colours into the bytes of a PNG file, and back again.
 * The sprite sheets (scripts/draw-sprite-sheets.mjs), their preview, the
 * templates and the quest event pictures are all written with it.
 *
 * - The grid is a list of rows, each a list of colours.
 * - A colour is '#rrggbb' (solid) or '#rrggbbaa' (aa = how solid, 00 to ff).
 * - null means "nothing here": a fully see-through pixel.
 *
 * A PNG is a fixed 8-byte signature, then "chunks": IHDR (the size and kind
 * of picture), IDAT (the pixels, squashed with zlib) and IEND (the end).
 * Each chunk ends with a CRC, a checksum the reader uses to spot damage.
 */
import { deflateSync, inflateSync } from 'node:zlib'

const SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])

/** The red, green, blue and alpha (0-255) of a colour like '#ff0000' or '#ff000080'. */
export const rgba = (color) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16))
  const a = color.length === 9 ? parseInt(color.slice(7, 9), 16) : 255
  return [r, g, b, a]
}

/** The pixel bytes: each row starts with a 0 ("no filter"), then 4 bytes (RGBA) per pixel. */
const rawPixels = (grid) => {
  const width = grid[0].length
  const stride = width * 4 + 1
  const raw = Buffer.alloc(stride * grid.length) // all zeros = see-through
  grid.forEach((line, y) =>
    line.forEach((color, x) => {
      if (color) Buffer.from(rgba(color)).copy(raw, y * stride + 1 + x * 4)
    }),
  )
  return raw
}

/** The bytes of a PNG file showing the grid. */
export const toPng = (grid) => {
  const header = Buffer.alloc(13)
  header.writeUInt32BE(grid[0].length, 0)
  header.writeUInt32BE(grid.length, 4)
  header[8] = 8 // 8 bits per channel
  header[9] = 6 // red, green, blue and see-through (alpha)
  return Buffer.concat([SIGNATURE, chunk('IHDR', header), chunk('IDAT', deflateSync(rawPixels(grid))), chunk('IEND', Buffer.alloc(0))])
}

/** One chunk: its length, its 4-letter type, its data, then the CRC of type + data. */
const chunk = (type, data) => {
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body) >>> 0)
  return Buffer.concat([length, body, crc])
}

/** The CRC-32 checksum of the bytes, the one PNG chunks end with. */
const crc32 = (buffer) => {
  let crc = 0xffffffff
  for (const byte of buffer) {
    crc ^= byte
    for (let k = 0; k < 8; k++) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1
  }
  return crc ^ 0xffffffff
}

// ---------------------------------------------------------------------------
// Reading a PNG back into a grid (for drawing a placeholder sheet faintly
// under its template). Only the kind this project writes: 8 bits per
// channel, RGBA (colour type 6), no interlacing.
// ---------------------------------------------------------------------------

/** A byte (0-255) as two hex digits, like 255 -> 'ff'. */
const hex = (byte) => byte.toString(16).padStart(2, '0')

/** The IHDR data and every IDAT chunk's data joined together (the squashed pixels). */
const readChunks = (bytes) => {
  let header = null
  const data = []
  for (let at = 8; at < bytes.length; ) {
    const length = bytes.readUInt32BE(at)
    const type = bytes.toString('ascii', at + 4, at + 8)
    const body = bytes.subarray(at + 8, at + 8 + length)
    if (type === 'IHDR') header = body
    if (type === 'IDAT') data.push(body)
    at += 12 + length // length, type, data, CRC
  }
  return { header, data: Buffer.concat(data) }
}

/** The Paeth guess: whichever of left, up and up-left is closest to left + up - up-left. */
const paeth = (left, up, upLeft) => {
  const guess = left + up - upLeft
  const [dl, du, dul] = [left, up, upLeft].map((value) => Math.abs(guess - value))
  if (dl <= du && dl <= dul) return left
  return du <= dul ? up : upLeft
}

/**
 * Undoes the per-row "filter" PNG writers may use to squash better: each
 * byte was stored as the difference from a guess (the byte to the left, the
 * one above, their average, or the Paeth guess), so add the guess back.
 */
const unfilter = (raw, width, height) => {
  const stride = width * 4
  const out = Buffer.alloc(stride * height)
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)]
    for (let i = 0; i < stride; i++) {
      const value = raw[y * (stride + 1) + 1 + i]
      const left = i >= 4 ? out[y * stride + i - 4] : 0
      const up = y > 0 ? out[(y - 1) * stride + i] : 0
      const upLeft = y > 0 && i >= 4 ? out[(y - 1) * stride + i - 4] : 0
      const guess = [0, left, up, (left + up) >> 1, paeth(left, up, upLeft)][filter]
      out[y * stride + i] = (value + guess) & 0xff
    }
  }
  return out
}

/** A PNG's pixels as a grid: '#rrggbbaa' for each pixel, null where it is fully see-through. */
export const fromPng = (bytes) => {
  const { header, data } = readChunks(bytes)
  const width = header.readUInt32BE(0)
  const height = header.readUInt32BE(4)
  if (header[8] !== 8 || header[9] !== 6 || header[12] !== 0) throw new Error('fromPng only reads 8-bit RGBA PNGs without interlacing')
  const pixels = unfilter(inflateSync(data), width, height)
  return Array.from({ length: height }, (_, y) =>
    Array.from({ length: width }, (_, x) => {
      const at = (y * width + x) * 4
      if (pixels[at + 3] === 0) return null
      return '#' + [0, 1, 2, 3].map((k) => hex(pixels[at + k])).join('')
    }),
  )
}
