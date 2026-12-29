import { describe, expect, it } from 'vitest'
import { DODGE_OVERSHOOT } from '../../../../config/effects'
import { angleOf, distance, FIGHTER_FRAME, middleOf, past, spotsFromBoxes } from '../effectSpots'

describe('spotsFromBoxes', () => {
  it('finds the middles of the fighters and a launch point ahead of the attacker', () => {
    const attacker = { x: 0, y: 0, width: 96, height: 96 }
    const found = spotsFromBoxes(attacker, [{ x: 200, y: 0, width: 96, height: 96 }])
    expect(found.actor).toEqual({ x: 48, y: 48 })
    expect(found.targets).toEqual([{ x: 248, y: 48 }])
    expect(found.launch.x).toBeGreaterThan(found.actor.x)
    expect(found.scale).toBe(96 / FIGHTER_FRAME)
  })

  it('never shrinks effects below one pixel per sprite pixel', () => {
    expect(spotsFromBoxes({ x: 0, y: 0, width: 10, height: 10 }, []).scale).toBe(1)
  })
})

describe('middleOf', () => {
  it('is the centre of a box', () => {
    expect(middleOf({ x: 10, y: 20, width: 30, height: 40 })).toEqual({ x: 25, y: 40 })
  })
})

describe('geometry', () => {
  it('measures distances', () => {
    expect(distance({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5)
  })

  it('measures angles like the screen: 0 is right, 90 is down', () => {
    expect(angleOf({ x: 0, y: 0 }, { x: 1, y: 0 })).toBe(0)
    expect(angleOf({ x: 0, y: 0 }, { x: 0, y: 1 })).toBe(90)
  })

  it('carries a missed shot on past the target along the same line', () => {
    const beyond = past({ x: 0, y: 0 }, { x: 10, y: 0 })
    expect(beyond).toEqual({ x: 10 * (1 + DODGE_OVERSHOOT), y: 0 })
  })
})
