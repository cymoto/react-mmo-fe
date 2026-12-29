import { describe, expect, it } from 'vitest'
import type { SailEvent } from '../../../../naval/events'
import { glideMs, glidePose } from '../glidePath'

/** Right two tiles, then up one: three steps. */
const sail: SailEvent = {
  kind: 'sail',
  shipId: 'p1',
  path: [
    { x: 5, y: 5 },
    { x: 6, y: 5 },
    { x: 7, y: 5 },
    { x: 7, y: 4 },
  ],
  startFacing: 'right',
  startSide: 'left',
}
const msPerTile = 100

/** Left one tile, then down two: the picture turns left, then keeps showing that side going down. */
const leftThenDown: SailEvent = {
  kind: 'sail',
  shipId: 'p1',
  path: [
    { x: 5, y: 5 },
    { x: 4, y: 5 },
    { x: 4, y: 6 },
    { x: 4, y: 7 },
  ],
  startFacing: 'up',
  startSide: 'right',
}

describe('a ship gliding along its course', () => {
  it('takes the time per tile for every step', () => {
    expect(glideMs(sail, msPerTile)).toBe(300)
  })

  it('starts on its own tile, facing its first step', () => {
    expect(glidePose(sail, 0, msPerTile)).toEqual({ x: 5, y: 5, facing: 'right', shownSide: 'right' })
  })

  it('is part way between two tiles part way through a step', () => {
    expect(glidePose(sail, 150, msPerTile)).toEqual({ x: 6.5, y: 5, facing: 'right', shownSide: 'right' })
  })

  it('turns to face the way of the step it is on', () => {
    expect(glidePose(sail, 250, msPerTile)).toEqual({ x: 7, y: 4.5, facing: 'up', shownSide: 'right' })
  })

  it('stops on the last tile, facing its last step, once the time is up', () => {
    expect(glidePose(sail, 999, msPerTile)).toEqual({ x: 7, y: 4, facing: 'up', shownSide: 'right' })
  })

  it('jumps straight to the end when there is no time to glide (reduced motion)', () => {
    expect(glideMs(sail, 0)).toBe(0)
    expect(glidePose(sail, 0, 0)).toEqual({ x: 7, y: 4, facing: 'up', shownSide: 'right' })
  })

  it('turns its picture on a left or right step, and keeps the side it showed on up and down steps', () => {
    expect(glidePose(leftThenDown, 50, msPerTile)).toMatchObject({ facing: 'left', shownSide: 'left' })
    expect(glidePose(leftThenDown, 150, msPerTile)).toMatchObject({ facing: 'down', shownSide: 'left' })
    expect(glidePose(leftThenDown, 999, msPerTile)).toMatchObject({ facing: 'down', shownSide: 'left' })
  })

  it('keeps the side it showed before it set off on a course of only up and down steps', () => {
    const upOnly: SailEvent = { ...leftThenDown, path: [{ x: 5, y: 5 }, { x: 5, y: 4 }], startSide: 'left' }
    expect(glidePose(upOnly, 50, msPerTile)).toMatchObject({ facing: 'up', shownSide: 'left' })
  })
})

// The browser's animation clock can give a first frame time a little before the glide's
// start time, so the time passed can be just under 0. That once crashed the whole screen
// (the step before the first one doesn't exist), so a glide must cope with it.
describe('glidePose before the glide has started', () => {
  it.each([-1, -16.7, -1000])('is at the start, facing the way it faced, when %d ms have passed', (elapsed) => {
    expect(glidePose(sail, elapsed, msPerTile)).toEqual({ x: 5, y: 5, facing: 'right', shownSide: 'left' })
  })

  it('stays at the start when the time is not a number', () => {
    expect(glidePose(sail, Number.NaN, msPerTile)).toEqual({ x: 5, y: 5, facing: 'right', shownSide: 'left' })
  })
})

// The other edges of a browser clock: exactly when the glide ends, long after it, and courses
// too short to have any steps. None of these may look up a tile the course doesn't have.
describe('glidePose at the edges of its time and its course', () => {
  it('is on the last tile exactly when the time is up', () => {
    expect(glidePose(sail, 300, msPerTile)).toEqual({ x: 7, y: 4, facing: 'up', shownSide: 'right' })
  })

  it('stays on the last tile long after the time is up', () => {
    expect(glidePose(sail, 1e9, msPerTile)).toMatchObject({ x: 7, y: 4 })
    expect(glidePose(sail, Number.POSITIVE_INFINITY, msPerTile)).toMatchObject({ x: 7, y: 4 })
  })

  it('stays put on a course of one tile (no steps), whatever the time', () => {
    const stayPut: SailEvent = { ...sail, path: [{ x: 2, y: 3 }] }
    expect(glideMs(stayPut, msPerTile)).toBe(0)
    for (const elapsed of [-5, 0, 50, 1e9]) expect(glidePose(stayPut, elapsed, msPerTile)).toEqual({ x: 2, y: 3, facing: 'right', shownSide: 'left' })
  })
})
