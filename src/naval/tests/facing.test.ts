import { describe, expect, it } from 'vitest'
import { directionBetween, oppositeOf, portOf, starboardOf, stepToward } from '../facing'

describe('facing', () => {
  it('steps one tile the way it faces (y counts down the screen)', () => {
    expect(stepToward({ x: 3, y: 3 }, 'up')).toEqual({ x: 3, y: 2 })
    expect(stepToward({ x: 3, y: 3 }, 'down')).toEqual({ x: 3, y: 4 })
    expect(stepToward({ x: 3, y: 3 }, 'left')).toEqual({ x: 2, y: 3 })
    expect(stepToward({ x: 3, y: 3 }, 'right')).toEqual({ x: 4, y: 3 })
  })

  it('knows the port (left) and starboard (right) side of a ship as it faces', () => {
    expect(portOf('up')).toBe('left')
    expect(starboardOf('up')).toBe('right')
    expect(portOf('right')).toBe('up')
    expect(starboardOf('right')).toBe('down')
    expect(portOf('down')).toBe('right')
    expect(portOf('left')).toBe('down')
  })

  it('knows the opposite way', () => {
    expect(oppositeOf('up')).toBe('down')
    expect(oppositeOf('left')).toBe('right')
  })

  it('names the way from one tile to the next', () => {
    expect(directionBetween({ x: 1, y: 1 }, { x: 1, y: 0 })).toBe('up')
    expect(directionBetween({ x: 1, y: 1 }, { x: 2, y: 1 })).toBe('right')
  })
})
