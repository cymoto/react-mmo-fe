import { describe, expect, it } from 'vitest'
import { battleKeyOf, directionOfKey, isAimerFireKey, isPageScrollKey, isSpaceKey, isSpaceLikeKey, isWasdKey, steeringDirectionOfKey, stepToward } from '../keys'

/**
 * What each single-key check says about each key, in one table. Columns: the key, the way it points
 * (directionOfKey), then isWasdKey, isSpaceLikeKey (Space or WASD: fires a shot or stops a marker),
 * isPageScrollKey (the keys the battle screen stops scrolling the page), isSpaceKey (only the space
 * bar: the aimers, where WASD steers instead) and isAimerFireKey (fires the shot or stops the marker
 * on the aimers). WASD is read in either case, so Caps Lock and Shift do not matter.
 * steeringDirectionOfKey (which way a key steers an aimer) reads the same four ways for the
 * crosshair, and only left and right for the strike bar (W, S, up and down do nothing there).
 */
const KEY_TABLE = [
  // key, direction, WASD, Space-like, page scroll, Space, aimer fire
  ['ArrowUp', 'up', false, false, true, false, false],
  ['ArrowDown', 'down', false, false, true, false, false],
  ['ArrowLeft', 'left', false, false, true, false, false],
  ['ArrowRight', 'right', false, false, true, false, false],
  ['w', 'up', true, true, false, false, false],
  ['W', 'up', true, true, false, false, false],
  ['A', 'left', true, true, false, false, false],
  ['s', 'down', true, true, false, false, false],
  ['S', 'down', true, true, false, false, false],
  ['D', 'right', true, true, false, false, false],
  [' ', undefined, false, true, true, true, true],
  ['Enter', undefined, false, false, false, false, true],
  ['Escape', undefined, false, false, false, false, false],
  ['x', undefined, false, false, false, false, false],
  ['q', undefined, false, false, false, false, false],
] as const

describe('the single-key checks', () => {
  it.each(KEY_TABLE)('reads %j', (key, direction, wasd, spaceLike, pageScroll, space, aimerFire) => {
    expect(directionOfKey(key)).toBe(direction)
    expect(isWasdKey(key)).toBe(wasd)
    expect(isSpaceLikeKey(key)).toBe(spaceLike)
    expect(isPageScrollKey(key)).toBe(pageScroll)
    expect(isSpaceKey(key)).toBe(space)
    expect(isAimerFireKey(key)).toBe(aimerFire)
    expect(steeringDirectionOfKey(key, 'all')).toBe(direction)
    expect(steeringDirectionOfKey(key, 'sideways')).toBe(direction === 'left' || direction === 'right' ? direction : undefined)
  })
})

describe('battleKeyOf', () => {
  it('turns arrows and WASD into directions', () => {
    expect(battleKeyOf('ArrowRight', false)).toBe('right')
    expect(battleKeyOf('w', false)).toBe('up')
  })

  it('reads Enter and Space as confirm, and Escape as back', () => {
    expect(battleKeyOf('Enter', false)).toBe('confirm')
    expect(battleKeyOf(' ', false)).toBe('confirm')
    expect(battleKeyOf('Escape', false)).toBe('back')
  })

  it('reads Tab as the next unit, and Shift+Tab as the one before', () => {
    expect(battleKeyOf('Tab', false)).toBe('nextUnit')
    expect(battleKeyOf('Tab', true)).toBe('previousUnit')
  })

  it('gives null for keys the battle grid does not use', () => {
    expect(battleKeyOf('x', false)).toBeNull()
  })
})

describe('stepToward', () => {
  it('moves one tile that way (y grows downward)', () => {
    expect(stepToward({ x: 2, y: 2 }, 'up')).toEqual({ x: 2, y: 1 })
    expect(stepToward({ x: 2, y: 2 }, 'down')).toEqual({ x: 2, y: 3 })
    expect(stepToward({ x: 2, y: 2 }, 'left')).toEqual({ x: 1, y: 2 })
    expect(stepToward({ x: 2, y: 2 }, 'right')).toEqual({ x: 3, y: 2 })
  })
})
