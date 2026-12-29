import { describe, expect, it } from 'vitest'
import { EFFECT_IDS, FLYING_FRAME_MS } from '../../../../config/effects'
import { effectSheet } from '../../../art/sprites'
import type { SpritePlay } from '../effectPlays'
import { flipFrames, flipTiming, moveFrames, transformAt } from '../effectKeyframes'

describe('moveFrames', () => {
  const play: SpritePlay = { key: 'k', effect: 'arrow', path: [{ x: 0, y: 0 }, { x: 100, y: 0 }], delayMs: 0, durationMs: 100, loop: true }

  it('moves from the first point to the last, seen the whole way', () => {
    const frames = moveFrames(play)
    expect(frames).toEqual([
      { opacity: 1, transform: transformAt({ x: 0, y: 0 }, 0, play) },
      { opacity: 1, transform: transformAt({ x: 100, y: 0 }, 0, play) },
    ])
  })

  it('fades out at the end for a miss', () => {
    expect(moveFrames({ ...play, fade: true }).at(-1)?.opacity).toBe(0)
  })

  it('goes over a high middle point for a lobbed shot', () => {
    const frames = moveFrames({ ...play, arc: true })
    expect(frames).toHaveLength(3)
    expect(frames[1].transform).toContain('translate(50px, -')
  })
})

describe('transformAt', () => {
  it('centres the sprite on the point and turns it', () => {
    expect(transformAt({ x: 3, y: 4 }, 90, {})).toBe('translate(3px, 4px) translate(-50%, -50%) rotate(90deg)')
  })

  it('pins a beam by its left end, and flips a mirrored sprite', () => {
    expect(transformAt({ x: 3, y: 4 }, 0, { beam: true, mirrored: true })).toBe('translate(3px, 4px) translate(0, -50%) rotate(0deg) scaleX(-1)')
  })
})

describe('the flip book', () => {
  it('slides the sheet one frame width per frame', () => {
    expect(flipFrames(16, 4)).toEqual([{ backgroundPosition: '0px 0px' }, { backgroundPosition: '-64px 0px' }])
  })

  it('loops a flying effect enough times to cover its flight', () => {
    const play: SpritePlay = { key: 'k', effect: 'arrow', path: [], delayMs: 10, durationMs: FLYING_FRAME_MS * 4 * 2.5, loop: true }
    expect(flipTiming(play, 4)).toEqual({ delay: 10, duration: FLYING_FRAME_MS * 4, iterations: 3, easing: 'steps(4, end)' })
  })

  it('plays a one-off effect once over its time', () => {
    const play: SpritePlay = { key: 'k', effect: 'arrow', path: [], delayMs: 0, durationMs: 500, loop: false }
    expect(flipTiming(play, 4)).toEqual({ delay: 0, duration: 500, easing: 'steps(4, end)' })
  })
})

// element.animate throws on a repeat count under 0, and a throw while the card draws can take the
// page down. A plan whose end comes before its start (a time under 0) must still loop at least once.
describe('the flip book with odd times', () => {
  it.each([0, -1, -500, Number.NaN])('loops a flying effect at least once when its time is %d', (durationMs) => {
    const play: SpritePlay = { key: 'k', effect: 'arrow', path: [], delayMs: 0, durationMs, loop: true }
    expect(flipTiming(play, 4).iterations).toBeGreaterThanOrEqual(1)
  })
})

// Every effect's sheet is flipped through in steps(frames): element.animate throws on steps(0),
// so every effect must have at least one frame and a size, whatever layout.json says.
describe('every effect sheet', () => {
  it.each([...EFFECT_IDS])('%s has at least one frame and a size', (id) => {
    const sheet = effectSheet(id)
    expect(sheet.frames).toBeGreaterThanOrEqual(1)
    expect(sheet.size).toBeGreaterThan(0)
  })
})
