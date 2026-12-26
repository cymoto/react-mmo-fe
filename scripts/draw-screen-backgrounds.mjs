/**
 * Draws a simple pixel-art scene for each screen into
 * public/art/backgrounds/<id>.svg (the id is the screen's name in lower case
 * with dashes, like "magic-academy"). The game shows it behind that screen's
 * panel, dimmed so the text stays easy to read.
 * Run it with:  node scripts/draw-screen-backgrounds.mjs
 *
 * Each scene is 96 x 54 pixels (16:9) and gets stretched to fill the panel
 * with hard pixel edges. A hand-drawn PNG at public/art/backgrounds/custom/<id>.png
 * wins over the drawn one (see public/art/backgrounds/README.md).
 *
 * It uses the same shaded-shape canvas as the other pictures (scripts/pixel-canvas.mjs),
 * without the dark outline, since a scene isn't a single object.
 *
 * The scenes are drawn in screen-backgrounds/scenes.mjs, from the shared walls,
 * floors and props in screen-backgrounds/pieces.mjs; this file writes them out.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Canvas } from './pixel-canvas.mjs'
import { HEIGHT, WIDTH } from './screen-backgrounds/pieces.mjs'
import { SCENES } from './screen-backgrounds/scenes.mjs'

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'art', 'backgrounds')

mkdirSync(OUT_DIR, { recursive: true })
for (const [id, draw] of Object.entries(SCENES)) {
  const canvas = new Canvas(WIDTH, HEIGHT)
  draw(canvas)
  writeFileSync(join(OUT_DIR, `${id}.svg`), canvas.toSvg())
}
console.log('Drew', Object.keys(SCENES).length, 'screen backgrounds.')
