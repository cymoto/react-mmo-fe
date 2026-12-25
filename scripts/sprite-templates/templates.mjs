/**
 * The sprite sheet templates: see-through sheets with guide marks to paint
 * over, and bigger "guide" pictures of the same marks with labels.
 * scripts/draw-sprite-templates.mjs saves them as PNGs; the rules for what a
 * sheet must look like are in public/art/sprites/README.md.
 *
 * Everything here is a grid of colours: a list of rows, each a list of
 * colours like '#ff3030' or '#9ca3af50' (the last two digits = how solid),
 * or null for "nothing here" (see-through).
 *
 * The marks come from the same poses the placeholder sheets are drawn from
 * (scripts/sprites/frame.mjs), so anything drawn on the marks lines up.
 */
import { ENEMY_ROWS, FRAME, FRAMES_PER_ROW, POSES, ROWS, bend, joints } from '../sprites/frame.mjs'
import { drawText, fillBox, fillSquare, textWidth } from './pixelFont.mjs'

/** The row just under the feet: the feet stand on y = 45, so the ground is y = 46. */
export const GROUND_Y = 46
/** The middle column of a frame. */
const MIDDLE_X = 24

/** Colours for the real-size templates: faint guides, bright hand and foot dots. */
export const SHEET_COLORS = {
  edge: '#2dd4bf60',
  ground: '#9ca3af90',
  body: '#9ca3af50',
  middle: '#9ca3af40',
  frontHand: '#ff3030',
  backHand: '#3080ff',
  feet: '#20c050',
  // The hair template's marks: the head's outline, its middle, and the eye (the face side, keep it clear).
  head: '#f59e0b90',
  headMiddle: '#f59e0b',
  eye: '#e879f9',
}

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

// ---------------------------------------------------------------------------
// Drawing on a grid
// ---------------------------------------------------------------------------

/** An empty (all see-through) grid. */
export function blankGrid(width, height, color = null) {
  return Array.from({ length: height }, () => Array(width).fill(color))
}

/**
 * A "pen" for one frame of a sheet: plot(x, y, colour) with x and y inside
 * the frame (0-47). It works out where that is on the whole sheet, and can
 * flip the frame left-to-right (enemies face left).
 */
function framePen(grid, row, column, mirror = false) {
  return (x, y, color) => {
    const fx = Math.round(mirror ? FRAME - 1 - x : x)
    const fy = Math.round(y)
    if (fx < 0 || fx >= FRAME || fy < 0 || fy >= FRAME) return
    grid[row * FRAME + fy][column * FRAME + fx] = color
  }
}

/** A one-pixel straight line from a to b (Bresenham's line: step along the longer side). */
function line(plot, [x0, y0], [x1, y1], color) {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1)
  for (let i = 0; i <= steps; i++) plot(x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps, color)
}

/** The outline of an ellipse: pixels inside it that touch a pixel outside it. */
function ellipseOutline(plot, [cx, cy], rx, ry, color) {
  const inside = (x, y) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const onEdge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !inside(x + dx, y + dy))
      if (inside(x, y) && onEdge) plot(x, y, color)
    }
  }
}

/** The outline of a box from (x0, y0) to (x1, y1), both corners included. */
export function boxOutline(plot, x0, y0, x1, y1, color) {
  line(plot, [x0, y0], [x1, y0], color)
  line(plot, [x0, y1], [x1, y1], color)
  line(plot, [x0, y0], [x0, y1], color)
  line(plot, [x1, y0], [x1, y1], color)
}

// ---------------------------------------------------------------------------
// The marks in one frame
// ---------------------------------------------------------------------------

function groundLine(plot, colors) {
  line(plot, [0, GROUND_Y], [FRAME - 1, GROUND_Y], colors.ground)
}

/**
 * A stick-figure outline of the body in a pose: head, chest, arms and legs,
 * bent at the elbows and knees the same way scripts/sprites/body.mjs bends them.
 */
function bodyOutline(plot, pose, colors) {
  const j = joints(pose)
  for (const [shoulder, hand] of [[j.frontShoulder, pose.front], [j.backShoulder, pose.back]]) {
    const elbow = bend(shoulder, hand, [-1, 1])
    line(plot, shoulder, elbow, colors.body)
    line(plot, elbow, hand, colors.body)
  }
  for (const [hip, foot] of [[j.frontHip, pose.feet[0]], [j.backHip, pose.feet[1]]]) {
    const knee = bend(hip, foot, [1, 0])
    line(plot, hip, knee, colors.body)
    line(plot, knee, foot, colors.body)
  }
  boxOutline(plot, 19, 23 + pose.bob, 28, 34 + pose.bob, colors.body)
  ellipseOutline(plot, j.head, 9, 8.5, colors.body)
}

/** One-pixel dots on the hands and feet, drawn last so nothing covers them. */
function handAndFootDots(plot, pose, colors) {
  pose.feet.forEach(([x, y]) => plot(x, y, colors.feet))
  plot(pose.back[0], pose.back[1], colors.backHand)
  plot(pose.front[0], pose.front[1], colors.frontHand)
}

/**
 * The hair template's marks on the head: its outline (the same circle the bodies draw),
 * a dot in its middle (the head joint, which every hair sheet follows), and the eye,
 * which hair must never cover (the face is on the right, 5 pixels from the middle).
 */
function headMarks(plot, pose, colors) {
  const [x, y] = joints(pose).head
  ellipseOutline(plot, [x, y], 9, 8.5, colors.head)
  plot(x, y, colors.headMiddle)
  for (let dy = 0; dy < 4; dy++) for (const dx of [5, 6]) plot(x + dx, y + dy, colors.eye)
}

/** A dotted line down the middle of the frame (every other pixel). */
function middleLine(plot, colors) {
  for (let y = 1; y < GROUND_Y; y += 2) plot(MIDDLE_X, y, colors.middle)
}

/** A faint box round the edge of the frame. */
function frameEdge(plot, colors) {
  boxOutline(plot, 0, 0, FRAME - 1, FRAME - 1, colors.edge)
}

// ---------------------------------------------------------------------------
// Whole sheets of marks
// ---------------------------------------------------------------------------

/** Every hero frame: ground, body outline from its pose, then the hand and foot dots (and the head marks, `withHead`). */
function heroMarks(colors, withEdges, withHead = false) {
  const grid = blankGrid(FRAME * FRAMES_PER_ROW, FRAME * ROWS.length)
  ROWS.forEach((row, r) =>
    POSES[row].forEach((pose, c) => {
      const plot = framePen(grid, r, c)
      if (withEdges) frameEdge(plot, colors)
      groundLine(plot, colors)
      bodyOutline(plot, pose, colors)
      if (withHead) headMarks(plot, pose, colors)
      handAndFootDots(plot, pose, colors)
    }),
  )
  return grid
}

/**
 * Every enemy frame: ground, the middle line, and a person-sized body
 * outline (flipped to face left) to show how big a normal enemy is.
 */
function enemyMarks(colors, withEdges) {
  const grid = blankGrid(FRAME * FRAMES_PER_ROW, FRAME * ENEMY_ROWS.length)
  ENEMY_ROWS.forEach((_, r) =>
    POSES.idle.forEach((pose, c) => {
      if (withEdges) frameEdge(framePen(grid, r, c), colors)
      const plot = framePen(grid, r, c, true)
      groundLine(plot, colors)
      middleLine(plot, colors)
      bodyOutline(plot, pose, colors)
    }),
  )
  return grid
}

/** The real-size hero template: 192 x 288, see-through, faint guides. */
export function heroTemplate() {
  return heroMarks(SHEET_COLORS, true)
}

/** The real-size hair template: the hero template plus the head's outline, middle and eye in every frame. */
export function hairTemplate() {
  return heroMarks(SHEET_COLORS, true, true)
}

/** The real-size enemy template: 192 x 96, see-through, faint guides. */
export function enemyTemplate() {
  return enemyMarks(SHEET_COLORS, true)
}

// ---------------------------------------------------------------------------
// The big guides: the marks 4 times bigger, with labels and a legend
// ---------------------------------------------------------------------------

const SCALE = 4
const LEFT = 136 // room for the row names
const TOP = 60 // room for the title and frame numbers
const LEGEND_LINE = 24
const CELL = FRAME * SCALE

/** Copies the marks in, each pixel as a SCALE x SCALE square, over a frame-coloured box with grid lines. */
function scaledMarks(guide, marks, colors) {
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
function bigHeroDots(guide, colors) {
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
function frameEdges(guide, rowCount, colors) {
  for (let c = 0; c <= FRAMES_PER_ROW; c++) fillBox(guide, LEFT + c * CELL - 1, TOP, 2, rowCount * CELL, colors.edge)
  for (let r = 0; r <= rowCount; r++) fillBox(guide, LEFT - 1, TOP + r * CELL - 1, FRAMES_PER_ROW * CELL + 2, 2, colors.edge)
}

/** The title, "FRAME 1" to "FRAME 4" over the columns, and each row's name and number on the left. */
function labels(guide, title, rows, colors) {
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
function legend(guide, items, top, colors) {
  items.forEach(([color, text], i) => {
    const y = top + i * LEGEND_LINE
    fillSquare(guide, LEFT, y, 12, color)
    drawText(guide, text, LEFT + 22, y + 1, 2, colors.text)
  })
}

/** A whole guide picture: background, labels, the scaled marks, frame edges, any extra marks, and the legend. */
function guide(marks, rows, title, items, extra = () => {}) {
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
function commonLegend(colors) {
  return [
    [colors.ground, 'GROUND LINE (Y 46) - FEET STAND ON THE ROW ABOVE IT'],
    [colors.edge, 'FRAME EDGE - EACH FRAME IS 48 X 48 PIXELS'],
    [colors.grid, 'GRID LINE EVERY 8 PIXELS'],
  ]
}

/** The big hero guide: 4x bigger, labelled, with a legend. */
export function heroGuide() {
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
export function hairGuide() {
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
export function enemyGuide() {
  const colors = GUIDE_COLORS
  return guide(enemyMarks(colors, false), ENEMY_ROWS, 'ENEMY SHEET 192 X 96 - FACES LEFT', [
    [colors.body, 'SIZE GUIDE - A PERSON-SIZED ENEMY'],
    [colors.middle, 'MIDDLE OF THE FRAME'],
    ...commonLegend(colors),
  ])
}
