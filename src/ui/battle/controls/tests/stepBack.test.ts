import { describe, expect, it } from 'vitest'
import type { Mode } from '../battleModes'
import { backToStart, escapeStep, stepBack } from '../stepBack'
import { testUnit } from '../../tests/fixtures'

const walking = (step: number): Extract<Mode, { kind: 'walking' }> => ({
  kind: 'walking',
  unit: 'a1',
  path: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }],
  step,
})

describe('escapeStep', () => {
  const walked = testUnit({ tile: { x: 2, y: 0 }, moved: true, movedFrom: { x: 0, y: 0 } })

  it('goes from picking a target back to the popup', () => {
    expect(escapeStep({ kind: 'targeting', unit: 'a1', move: 'attack' }, walked)).toEqual({ next: { kind: 'acting', unit: 'a1' } })
  })

  it('from the popup, undoes the walk and leaves the adventurer picked on their first tile', () => {
    expect(escapeStep({ kind: 'acting', unit: 'a1' }, walked)).toEqual({
      next: { kind: 'moving', unit: 'a1', path: [{ x: 0, y: 0 }] },
      cancelMoveOf: 'a1',
    })
  })

  it('lets go while picking where to walk, and does nothing with nobody picked', () => {
    expect(escapeStep({ kind: 'moving', unit: 'a1', path: [] }, walked)).toEqual({ next: { kind: 'idle' } })
    expect(escapeStep({ kind: 'idle' }, undefined)).toBeNull()
  })
})

describe('stepBack', () => {
  it('goes from picking a target back to the menu', () => {
    expect(stepBack({ kind: 'targeting', unit: 'a1', move: 'attack' })).toEqual({ next: { kind: 'acting', unit: 'a1' } })
  })

  it('takes the walk back from the menu', () => {
    expect(stepBack({ kind: 'acting', unit: 'a1' })).toEqual({ next: { kind: 'idle' }, cancelMoveOf: 'a1' })
  })

  it('lets go while moving, and does nothing when idle or walking', () => {
    expect(stepBack({ kind: 'moving', unit: 'a1', path: [] })).toEqual({ next: { kind: 'idle' } })
    expect(stepBack({ kind: 'idle' })).toBeNull()
    expect(stepBack(walking(0))).toBeNull()
  })
})

describe('backToStart (Escape)', () => {
  it('takes a walked adventurer back to where they started, still picked so another square can be chosen', () => {
    const walked = testUnit({ tile: { x: 3, y: 0 }, moved: true, movedFrom: { x: 1, y: 0 } })
    expect(backToStart({ kind: 'acting', unit: 'a1' }, walked)).toEqual({ next: { kind: 'moving', unit: 'a1', path: [{ x: 1, y: 0 }] }, cancelMoveOf: 'a1' })
  })

  it('also goes all the way back from picking a target', () => {
    const walked = testUnit({ tile: { x: 3, y: 0 }, moved: true, movedFrom: { x: 1, y: 0 } })
    expect(backToStart({ kind: 'targeting', unit: 'a1', move: 'attack' }, walked)?.cancelMoveOf).toBe('a1')
  })

  it('lets go while moving, and does nothing when idle', () => {
    expect(backToStart({ kind: 'moving', unit: 'a1', path: [] }, testUnit())).toEqual({ next: { kind: 'idle' } })
    expect(backToStart({ kind: 'idle' }, undefined)).toBeNull()
  })
})
