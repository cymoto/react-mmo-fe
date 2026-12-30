/**
 * The rules scripts/png-to-svg.mjs uses to swap one of the game's SVG pictures
 * (a ship, a building, a map picture, an icon...) for a PNG you drew.
 *
 * Most still pictures in public/art/ are SVGs drawn by code, and the game asks for
 * them by their .svg name. A pixel art app saves PNGs, so instead of changing the
 * code, the PNG is put inside a tiny SVG: an <image> whose picture is the PNG itself,
 * written out as text (base64). The browser shows it like any other picture.
 *
 * Pure: these get the file's bytes or text and never touch the disk.
 */
import { pngSize } from './checkSheet.mjs'

/** A picture's width and height from its viewBox ("0 0 48 72" is 48 wide, 72 tall), or null if it has none. */
export const svgSize = (svgText) => {
  const viewBox = svgText.match(/viewBox="\s*[\d.-]+\s+[\d.-]+\s+([\d.]+)\s+([\d.]+)\s*"/)
  return viewBox ? { width: Number(viewBox[1]), height: Number(viewBox[2]) } : null
}

/**
 * What's wrong with using this PNG in place of this SVG, or null when it's fine.
 * The PNG must be exactly the picture's size, so it lines up with the tiles and the rest of the art.
 */
export const swapProblem = (pngBytes, svgText) => {
  const png = pngSize(pngBytes)
  if (!png) return 'Your file is not a PNG. Export it as a PNG (renaming a JPG to .png does not count).'
  const want = svgSize(svgText)
  if (!want || (png.width === want.width && png.height === want.height)) return null
  return `Your PNG is ${png.width} x ${png.height} pixels, but the picture it replaces is ${want.width} x ${want.height}. Export it at ${want.width} x ${want.height} (100% scale).`
}

/**
 * An SVG the same size as the PNG that shows the PNG. "image-rendering: pixelated" keeps
 * every pixel a hard square when the game shows it bigger, instead of blurring it.
 */
export const pngInSvg = (pngBytes) => {
  const { width, height } = pngSize(pngBytes)
  const href = `data:image/png;base64,${pngBytes.toString('base64')}`
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">` +
    `<image width="${width}" height="${height}" href="${href}" style="image-rendering:crisp-edges;image-rendering:pixelated"/>` +
    '</svg>\n'
  )
}
