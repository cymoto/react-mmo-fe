import { describe, expect, it } from 'vitest'
import { figureKey, rowPositionY } from '../SpriteFigure'

describe('rowPositionY', () => {
  it('spreads the rows from 0% (top) to 100% (bottom)', () => {
    expect(rowPositionY(0, 3)).toBe('0%')
    expect(rowPositionY(1, 3)).toBe('50%')
    expect(rowPositionY(2, 3)).toBe('100%')
  })

  it('keeps a one-row sheet at the top', () => {
    expect(rowPositionY(0, 1)).toBe('0%')
  })
})

describe('figureKey', () => {
  const body = { kind: 'body', id: 'male-pale' } as const
  const hair = { kind: 'hair', id: 'bob-teal' } as const

  it('changes when any one layer changes, so the whole figure restarts together and the hair never drifts from the head', () => {
    const before = figureKey([body, hair])
    expect(figureKey([{ kind: 'body', id: 'male-tan' }, hair])).not.toBe(before)
    expect(figureKey([body, { kind: 'hair', id: 'bob-red' }])).not.toBe(before)
  })

  it('changes when a layer changes tier (Copper armor swapped for Sapphire)', () => {
    const armor = { kind: 'heroArmor', id: 'plate-armor' } as const
    expect(figureKey([body, { kind: 'heroArmor', id: 'plate-armor@sapphire' }])).not.toBe(figureKey([body, armor]))
  })

  it('stays the same for the same layers', () => {
    expect(figureKey([body, hair])).toBe(figureKey([{ ...body }, { ...hair }]))
  })
})
