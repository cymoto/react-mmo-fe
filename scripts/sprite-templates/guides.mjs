/**
 * The big guide pictures: the template marks (templates.mjs) 4 times bigger, with
 * the title, frame and row labels, and a legend of what each colour means.
 * scripts/draw-sprite-templates.mjs saves them as PNGs next to the templates.
 */
import { ENEMY_ROWS, FRAME, FRAMES_PER_ROW, POSES, ROWS } from '../sprites/frame.mjs'
import { drawText, fillBox, fillSquare, textWidth } from './pixelFont.mjs'
import { blankGrid, enemyMarks, heroMarks } from './templates.mjs'

/** Colours for the big guides, all solid, on a dark teal background. */
const GUIDE_COLORS = {
  background: '#0b1514',
  frameFill: '#12201e',
  grid: '#1d302d',
  edge: '#2dd4bf',
  ground: '#8a8f98',
  body: '#56706b',
  middle: '#3e5450',
  frontHand: '#ff4040',
  backHand: '#4d8dff',
  feet: '#34d058',
  head: '#b87a12',
  headMiddle: '#f59e0b',
  eye: '#e879f9',
  title: '#5eead4',
  text: '#e5e7eb',
}

const SCALE = 4
const LEFT = 136 // room for the row names
const TOP = 60 // room for the title and frame numbers
const LEGEND_LINE = 24
const CELL = FRAME * SCALE

/** Copies the marks in, each pixel as a SCALE x SCALE square, over a frame-coloured box with grid lines. */
const scaledMarks = (guide, marks, colors) => {
  const width = marks[0].length
  const height = marks.length
  fillBox(guide, LEFT, TOP, width * SCALE, height * SCALE, colors.frameFill)
  for (let x = 8; x < width; x += 8) fillBox(guide, LEFT + x * SCALE, TOP, 1, height * SCALE, colors.grid)
  for (let y = 8; y < height; y += 8) fillBox(guide, LEFT, TOP + y * SCALE, width * SCALE, 1, colors.grid)
  marks.forEach((line, y) => line.forEach((color, x) => color && fillSquare(guide, LEFT + x * SCALE, TOP + y * SCALE, SCALE, color)))
}

/**
 * Bigger hand and foot dots for the hero guide: one sheet pixel is only a
 * 4 x 4 square there, so each dot is drawn as a bigger square centred on it.
 */
const bigHeroDots = (guide, colors) => {
  const dot = (row, column, [x, y], color, size) => {
    const centreX = LEFT + (column * FRAME + x) * SCALE + SCALE / 2
    const centreY = TOP + (row * FRAME + y) * SCALE + SCALE / 2
    fillSquare(guide, centreX - size / 2, centreY - size / 2, size, color)
  }
  ROWS.forEach((row, r) =>
    POSES[row].forEach((pose, c) => {
      pose.feet.forEach((foot) => dot(r, c, foot, colors.feet, 8))
      dot(r, c, pose.back, colors.backHand, 10)
      dot(r, c, pose.front, colors.frontHand, 10)
    }),
  )
}

/** Two-pixel teal lines round every frame. */
const frameEdges = (guide, rowCount, colors) => {
  for (let c = 0; c <= FRAMES_PER_ROW; c++) fillBox(guide, LEFT + c * CELL - 1, TOP, 2, rowCount * CELL, colors.edge)
  for (let r = 0; r <= rowCount; r++) fillBox(guide, LEFT - 1, TOP + r * CELL - 1, FRAMES_PER_ROW * CELL + 2, 2, colors.edge)
}

/** The title, "FRAME 1" to "FRAME 4" over the columns, and each row's name and number on the left. */
const labels = (guide, title, rows, colors) => {
  drawText(guide, title, LEFT, 10, 3, colors.title)
  for (let c = 0; c < FRAMES_PER_ROW; c++) {
    const text = `FRAME ${c + 1}`
    drawText(guide, text, LEFT + c * CELL + (CELL - textWidth(text, 2)) / 2, TOP - 16, 2, colors.text)
  }
  rows.forEach((row, r) => {
    drawText(guide, row, 8, TOP + r * CELL + CELL / 2 - 14, 3, colors.title)
    drawText(guide, `ROW ${r + 1}`, 8, TOP + r * CELL + CELL / 2 + 6, 2, colors.text)
  })
}

/** Under the sheet: a coloured square and what it means, one per line. */
const legend = (guide, items, top, colors) => {
  items.forEach(([color, text], i) => {
    const y = top + i * LEGEND_LINE
    fillSquare(guide, LEFT, y, 12, color)
    drawText(guide, text, LEFT + 22, y + 1, 2, colors.text)
  })
}

/** A whole guide picture: background, labels, the scaled marks, frame edges, any extra marks, and the legend. */
const guide = (marks, rows, title, items, extra = () => {}) => {
  const colors = GUIDE_COLORS
  const sheetHeight = rows.length * CELL
  const legendTop = TOP + sheetHeight + 20
  const width = LEFT + FRAMES_PER_ROW * CELL + 16
  const height = legendTop + items.length * LEGEND_LINE + 8
  const picture = blankGrid(width, height, colors.background)
  labels(picture, title, rows, colors)
  scaledMarks(picture, marks, colors)
  frameEdges(picture, rows.length, colors)
  extra(picture, colors)
  legend(picture, items, legendTop, colors)
  return picture
}

/** The common legend lines: ground, frame edge and grid. */
const commonLegend = (colors) => {
  return [
    [colors.ground, 'GROUND LINE (Y 46) - FEET STAND ON THE ROW ABOVE IT'],
    [colors.edge, 'FRAME EDGE - EACH FRAME IS 48 X 48 PIXELS'],
    [colors.grid, 'GRID LINE EVERY 8 PIXELS'],
  ]
}

/** The big hero guide: 4x bigger, labelled, with a legend. */
export const heroGuide = () => {
  const colors = GUIDE_COLORS
  return guide(heroMarks(colors, false), ROWS, 'HERO SHEET 192 X 288 - FACES RIGHT', [
    [colors.frontHand, 'FRONT HAND - WEAPON GRIP GOES HERE'],
    [colors.backHand, 'BACK HAND'],
    [colors.feet, 'FEET'],
    [colors.body, 'BODY GUIDE (HEAD, CHEST, ARMS, LEGS)'],
    ...commonLegend(colors),
  ], bigHeroDots)
}

/** The big hair guide: the hero guide with the head marks, 4x bigger, labelled, with a legend. */
export const hairGuide = () => {
  const colors = GUIDE_COLORS
  return guide(heroMarks(colors, false, true), ROWS, 'HAIR SHEET 192 X 288 - FOLLOW THE HEAD', [
    [colors.headMiddle, 'MIDDLE OF THE HEAD - IT SINKS A PIXEL WHEN THE HERO BOBS'],
    [colors.head, 'THE HEAD (THE BODY IS BALD) - COVER THE TOP AND BACK'],
    [colors.eye, 'THE EYE - KEEP THE FACE CLEAR'],
    [colors.body, 'BODY GUIDE (HEAD, CHEST, ARMS, LEGS)'],
    ...commonLegend(colors),
  ])
}

/** The big enemy guide: 4x bigger, labelled, with a legend. */
export const enemyGuide = () => {
  const colors = GUIDE_COLORS
  return guide(enemyMarks(colors, false), ENEMY_ROWS, 'ENEMY SHEET 192 X 96 - FACES LEFT', [
    [colors.body, 'SIZE GUIDE - A PERSON-SIZED ENEMY'],
    [colors.middle, 'MIDDLE OF THE FRAME'],
    ...commonLegend(colors),
  ])
}
