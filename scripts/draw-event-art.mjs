/**
 * Draws every quest event's picture into public/art/events/<image>.png, 384 x 216 pixels (16:9).
 * The image name is the one in src/quests/story/data/events.json (like "wolves").
 * Run it with:  node scripts/draw-event-art.mjs
 *
 * The scenes are drawn with the shared shaded-shape canvas (scripts/pixel-canvas.mjs), without
 * the dark outline, since a scene isn't a single object. They live in scripts/event-art/: the
 * shared sky, ground and props in pieces.mjs, and the scenes in the group-*.mjs files, each of
 * which exports SCENES, an object of image name -> draw(canvas). This file writes them all out.
 */
import { readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { Canvas } from './pixel-canvas.mjs'
import { toPng } from './sprite-templates/png.mjs'
import { HEIGHT, WIDTH } from './event-art/pieces.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const SCENE_DIR = join(HERE, 'event-art')
const OUT_DIR = join(HERE, '..', 'public', 'art', 'events')

/** Every scene from every group file, as [image name, draw] pairs. */
const allScenes = async () => {
  const groups = readdirSync(SCENE_DIR).filter((name) => /^group-.*\.mjs$/.test(name)).sort()
  const modules = await Promise.all(groups.map((name) => import(pathToFileURL(join(SCENE_DIR, name)).href)))
  return modules.flatMap((module) => Object.entries(module.SCENES))
}

/** Draws one scene on a fresh canvas and saves it as a PNG. */
const drawScene = ([image, draw]) => {
  const canvas = new Canvas(WIDTH, HEIGHT)
  draw(canvas)
  writeFileSync(join(OUT_DIR, `${image}.png`), toPng(canvas.pixels))
}

const scenes = await allScenes()
scenes.forEach(drawScene)
console.log('Drew', scenes.length, 'quest event pictures.')
