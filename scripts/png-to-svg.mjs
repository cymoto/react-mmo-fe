/**
 * Swaps one of the game's SVG pictures (a ship, a building, a map picture, an icon...)
 * for a PNG you drew, without touching the code. Run it with:
 *
 *   npm run png-to-svg -- my-escort.png public/art/naval/ships/escort-side.svg
 *
 * It checks that your PNG is exactly the picture's size, then writes over the SVG with a
 * tiny SVG that holds your PNG (see scripts/custom-sprites/pngToSvg.mjs). Keep your PNG:
 * if someone runs that picture's drawing script again, it draws over your file, and you
 * run this again to put yours back.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { pngInSvg, swapProblem } from './custom-sprites/pngToSvg.mjs'

/** Stops with a message and exit code 1. */
const fail = (message) => {
  console.log(message)
  process.exit(1)
}

const main = () => {
  const [pngPath, svgPath] = process.argv.slice(2)
  if (!pngPath || !svgPath) fail('Usage: npm run png-to-svg -- <your picture.png> <public/art/.../picture.svg>')
  if (!existsSync(pngPath)) fail(`Can't find your PNG: ${pngPath}`)
  if (!svgPath.endsWith('.svg') || !existsSync(svgPath)) fail(`${svgPath} isn't one of the game's SVG pictures. Copy the path from public/art/REPLACE-THE-ART.md.`)
  const png = readFileSync(pngPath)
  const problem = swapProblem(png, readFileSync(svgPath, 'utf8'))
  if (problem) fail(`WRONG  ${problem}`)
  writeFileSync(svgPath, pngInSvg(png))
  console.log(`OK     ${svgPath} now shows ${pngPath}. Run npm run dev and look at it in the game.`)
}

main()
