/**
 * The sprite sheet templates: see-through sheets with guide marks to paint
 * over. The bigger "guide" pictures of the same marks, with labels, are in guides.mjs.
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

// ---------------------------------------------------------------------------
// Drawing on a grid
// ---------------------------------------------------------------------------

/** An empty (all see-through) grid. */
export const blankGrid = (width, height, color = null) => {
  return Array.from({ length: height }, () => Array(width).fill(color))
}

/**
 * A "pen" for one frame of a sheet: plot(x, y, colour) with x and y inside
 * the frame (0-47). It works out where that is on the whole sheet, and can
 * flip the frame left-to-right (enemies face left).
 */
const framePen = (grid, row, column, mirror = false) => {
  return (x, y, color) => {
    const fx = Math.round(mirror ? FRAME - 1 - x : x)
    const fy = Math.round(y)
    if (fx < 0 || fx >= FRAME || fy < 0 || fy >= FRAME) return
    grid[row * FRAME + fy][column * FRAME + fx] = color
  }
}

/** A one-pixel straight line from a to b (Bresenham's line: step along the longer side). */
const line = (plot, [x0, y0], [x1, y1], color) => {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1)
  for (let i = 0; i <= steps; i++) plot(x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps, color)
}

/** The outline of an ellipse: pixels inside it that touch a pixel outside it. */
const ellipseOutline = (plot, [cx, cy], rx, ry, color) => {
  const inside = (x, y) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const onEdge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !inside(x + dx, y + dy))
      if (inside(x, y) && onEdge) plot(x, y, color)
    }
  }
}

/** The outline of a box from (x0, y0) to (x1, y1), both corners included. */
export const boxOutline = (plot, x0, y0, x1, y1, color) => {
  line(plot, [x0, y0], [x1, y0], color)
  line(plot, [x0, y1], [x1, y1], color)
  line(plot, [x0, y0], [x0, y1], color)
  line(plot, [x1, y0], [x1, y1], color)
}

// ---------------------------------------------------------------------------
// The marks in one frame
// ---------------------------------------------------------------------------

const groundLine = (plot, colors) => {
  line(plot, [0, GROUND_Y], [FRAME - 1, GROUND_Y], colors.ground)
}

/**
 * A stick-figure outline of the body in a pose: head, chest, arms and legs,
 * bent at the elbows and knees the same way scripts/sprites/body.mjs bends them.
 */
const bodyOutline = (plot, pose, colors) => {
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
const handAndFootDots = (plot, pose, colors) => {
  pose.feet.forEach(([x, y]) => plot(x, y, colors.feet))
  plot(pose.back[0], pose.back[1], colors.backHand)
  plot(pose.front[0], pose.front[1], colors.frontHand)
}

/**
 * The hair template's marks on the head: its outline (the same circle the bodies draw),
 * a dot in its middle (the head joint, which every hair sheet follows), and the eye,
 * which hair must never cover (the face is on the right, 5 pixels from the middle).
 */
const headMarks = (plot, pose, colors) => {
  const [x, y] = joints(pose).head
  ellipseOutline(plot, [x, y], 9, 8.5, colors.head)
  plot(x, y, colors.headMiddle)
  for (let dy = 0; dy < 4; dy++) for (const dx of [5, 6]) plot(x + dx, y + dy, colors.eye)
}

/** A dotted line down the middle of the frame (every other pixel). */
const middleLine = (plot, colors) => {
  for (let y = 1; y < GROUND_Y; y += 2) plot(MIDDLE_X, y, colors.middle)
}

/** A faint box round the edge of the frame. */
const frameEdge = (plot, colors) => {
  boxOutline(plot, 0, 0, FRAME - 1, FRAME - 1, colors.edge)
}

// ---------------------------------------------------------------------------
// Whole sheets of marks
// ---------------------------------------------------------------------------

/** Every hero frame: ground, body outline from its pose, then the hand and foot dots (and the head marks, `withHead`). */
export const heroMarks = (colors, withEdges, withHead = false) => {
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
export const enemyMarks = (colors, withEdges) => {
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
export const heroTemplate = () => {
  return heroMarks(SHEET_COLORS, true)
}

/** The real-size hair template: the hero template plus the head's outline, middle and eye in every frame. */
export const hairTemplate = () => {
  return heroMarks(SHEET_COLORS, true, true)
}

/** The real-size enemy template: 192 x 96, see-through, faint guides. */
export const enemyTemplate = () => {
  return enemyMarks(SHEET_COLORS, true)
}
