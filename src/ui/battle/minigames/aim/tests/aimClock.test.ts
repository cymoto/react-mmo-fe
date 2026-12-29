/**
 * The aiming card's moving parts at the edges of their clock (see
 * minigames/tests/clockTime.test.ts for why): a time just under 0, or not a number,
 * counts as the moment the card opened, so the crosshair is never drawn at "NaN%".
 */
import { describe, expect, it } from 'vitest'
import { crosshairAt, crosshairPlacement, focusAt, randomCrosshairPath } from '../crosshair'
import { aimTimeUp } from '../shotChecks'
import { randomTargetPath, targetAt } from '../targetPath'
import { testUnit } from '../../../tests/fixtures'

/** Random numbers that go round a fixed list, so a test path is always the same. */
const listRandom = (values: number[]): () => number => {
  let next = 0
  return () => values[next++ % values.length]
}

const crosshair = randomCrosshairPath(listRandom([0.2, 0.7, 0.4]), 1, { smooth: 0.2, focus: 0.5 })
const target = randomTargetPath(listRandom([0.6, 0.1, 0.9]), testUnit({ agility: 6 }))

describe.each([-16.7, Number.NaN])('the aiming card when the time is %d', (elapsed) => {
  it('has the crosshair and its focus where they start', () => {
    expect(crosshairAt(crosshair, elapsed, 1)).toEqual(crosshairAt(crosshair, 0, 1))
    expect(focusAt(crosshair, elapsed, 1)).toBe(focusAt(crosshair, 0, 1))
  })

  it('has the target where it starts', () => {
    expect(targetAt(target, elapsed, 1)).toEqual(targetAt(target, 0, 1))
  })

  it('draws the crosshair at a real place', () => {
    const place = crosshairPlacement(crosshairAt(crosshair, elapsed, 1))
    expect(place.left + place.top).not.toContain('NaN')
  })
})

describe('aimTimeUp', () => {
  it('is up exactly at the limit and after it, not just before', () => {
    expect(aimTimeUp(2999, 3000)).toBe(false)
    expect(aimTimeUp(3000, 3000)).toBe(true)
    expect(aimTimeUp(1e9, 3000)).toBe(true)
  })
})
