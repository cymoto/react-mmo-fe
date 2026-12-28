import { describe, expect, it } from 'vitest'
import { battleKeyOf, directionOfKey, isAimerFireKey, isPageScrollKey, isSpaceKey, isSpaceLikeKey, isWasdKey, steeringDirectionOfKey, stepToward } from '../keys'

describe('directionOfKey', () => {
  it('reads the arrow keys', () => {
    expect(directionOfKey('ArrowUp')).toBe('up')
    expect(directionOfKey('ArrowDown')).toBe('down')
    expect(directionOfKey('ArrowLeft')).toBe('left')
    expect(directionOfKey('ArrowRight')).toBe('right')
  })

  it('reads WASD the same way, in either case (so Caps Lock and Shift do not matter)', () => {
    expect(directionOfKey('w')).toBe('up')
    expect(directionOfKey('A')).toBe('left')
    expect(directionOfKey('s')).toBe('down')
    expect(directionOfKey('D')).toBe('right')
  })

  it('ignores other keys', () => {
    expect(directionOfKey('x')).toBeUndefined()
    expect(directionOfKey('Enter')).toBeUndefined()
    expect(directionOfKey(' ')).toBeUndefined()
  })
})

describe('isWasdKey and isSpaceLikeKey', () => {
  it('knows the WASD keys', () => {
    expect(['w', 'a', 's', 'd', 'W', 'D'].every(isWasdKey)).toBe(true)
    expect(isWasdKey('ArrowUp')).toBe(false)
    expect(isWasdKey('q')).toBe(false)
  })

  it('counts Space and any WASD key as Space (to fire a shot or stop a marker)', () => {
    expect(isSpaceLikeKey(' ')).toBe(true)
    expect(isSpaceLikeKey('w')).toBe(true)
    expect(isSpaceLikeKey('S')).toBe(true)
    expect(isSpaceLikeKey('ArrowUp')).toBe(false)
    expect(isSpaceLikeKey('Enter')).toBe(false)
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

describe('isPageScrollKey: the keys the battle screen stops scrolling the page', () => {
  it('is true for Space and the arrow keys', () => {
    expect(isPageScrollKey(' ')).toBe(true)
    expect(isPageScrollKey('ArrowDown')).toBe(true)
    expect(isPageScrollKey('ArrowLeft')).toBe(true)
  })

  it('is false for WASD and other keys (they never scroll)', () => {
    expect(isPageScrollKey('s')).toBe(false)
    expect(isPageScrollKey('Enter')).toBe(false)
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

describe('isSpaceKey: only the space bar (the aimers, where WASD steers instead)', () => {
  it('is true for Space and nothing else', () => {
    expect(isSpaceKey(' ')).toBe(true)
    expect(isSpaceKey('w')).toBe(false)
    expect(isSpaceKey('ArrowUp')).toBe(false)
  })
})

describe('isAimerFireKey: what fires the shot or stops the marker on the aimers', () => {
  it('is true for Space and Enter', () => {
    expect(isAimerFireKey(' ')).toBe(true)
    expect(isAimerFireKey('Enter')).toBe(true)
  })

  it('is false for the steering keys and anything else', () => {
    expect(isAimerFireKey('w')).toBe(false)
    expect(isAimerFireKey('ArrowLeft')).toBe(false)
    expect(isAimerFireKey('Escape')).toBe(false)
  })
})

describe('steeringDirectionOfKey: which way a key steers an aimer', () => {
  it('reads all four ways, arrows and WASD, for the crosshair', () => {
    expect(steeringDirectionOfKey('ArrowUp', 'all')).toBe('up')
    expect(steeringDirectionOfKey('s', 'all')).toBe('down')
    expect(steeringDirectionOfKey('A', 'all')).toBe('left')
    expect(steeringDirectionOfKey('ArrowRight', 'all')).toBe('right')
  })

  it('reads only left and right for the strike bar (W, S, up and down do nothing there)', () => {
    expect(steeringDirectionOfKey('a', 'sideways')).toBe('left')
    expect(steeringDirectionOfKey('ArrowRight', 'sideways')).toBe('right')
    expect(steeringDirectionOfKey('w', 'sideways')).toBeUndefined()
    expect(steeringDirectionOfKey('ArrowDown', 'sideways')).toBeUndefined()
  })

  it('ignores other keys', () => {
    expect(steeringDirectionOfKey(' ', 'all')).toBeUndefined()
    expect(steeringDirectionOfKey('q', 'all')).toBeUndefined()
  })
})
