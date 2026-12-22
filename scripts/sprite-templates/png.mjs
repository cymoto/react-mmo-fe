/**
 * Turns a grid of colours into the bytes of a PNG file (the same way
 * scripts/draw-sprite-sheets.mjs does, plus see-through colours).
 *
 * - The grid is a list of rows, each a list of colours.
 * - A colour is '#rrggbb' (solid) or '#rrggbbaa' (aa = how solid, 00 to ff).
 * - null means "nothing here": a fully see-through pixel.
 *
 * A PNG is a fixed 8-byte signature, then "chunks": IHDR (the size and kind
 * of picture), IDAT (the pixels, squashed with zlib) and IEND (the end).
 * Each chunk ends with a CRC, a checksum the reader uses to spot damage.
 */
import { deflateSync } from 'node:zlib'

const SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])

/** The red, green, blue and alpha (0-255) of a colour like '#ff0000' or '#ff000080'. */
export function rgba(color) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16))
  const a = color.length === 9 ? parseInt(color.slice(7, 9), 16) : 255
  return [r, g, b, a]
}

/** The pixel bytes: each row starts with a 0 ("no filter"), then 4 bytes (RGBA) per pixel. */
function rawPixels(grid) {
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

export function toPng(grid) {
  const header = Buffer.alloc(13)
  header.writeUInt32BE(grid[0].length, 0)
  header.writeUInt32BE(grid.length, 4)
  header[8] = 8 // 8 bits per channel
  header[9] = 6 // red, green, blue and see-through (alpha)
  return Buffer.concat([SIGNATURE, chunk('IHDR', header), chunk('IDAT', deflateSync(rawPixels(grid))), chunk('IEND', Buffer.alloc(0))])
}

/** One chunk: its length, its 4-letter type, its data, then the CRC of type + data. */
function chunk(type, data) {
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body) >>> 0)
  return Buffer.concat([length, body, crc])
}

function crc32(buffer) {
  let crc = 0xffffffff
  for (const byte of buffer) {
    crc ^= byte
    for (let k = 0; k < 8; k++) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1
  }
  return crc ^ 0xffffffff
}
