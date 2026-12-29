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
}
const msPerTile = 100

describe('a ship gliding along its course', () => {
  it('takes the time per tile for every step', () => {
    expect(glideMs(sail, msPerTile)).toBe(300)
  })

  it('starts on its own tile, facing its first step', () => {
    expect(glidePose(sail, 0, msPerTile)).toEqual({ x: 5, y: 5, facing: 'right' })
  })

  it('is part way between two tiles part way through a step', () => {
    expect(glidePose(sail, 150, msPerTile)).toEqual({ x: 6.5, y: 5, facing: 'right' })
  })

  it('turns to face the way of the step it is on', () => {
    expect(glidePose(sail, 250, msPerTile)).toEqual({ x: 7, y: 4.5, facing: 'up' })
  })

  it('stops on the last tile, facing its last step, once the time is up', () => {
    expect(glidePose(sail, 999, msPerTile)).toEqual({ x: 7, y: 4, facing: 'up' })
  })

  it('jumps straight to the end when there is no time to glide (reduced motion)', () => {
    expect(glideMs(sail, 0)).toBe(0)
    expect(glidePose(sail, 0, 0)).toEqual({ x: 7, y: 4, facing: 'up' })
  })
})
