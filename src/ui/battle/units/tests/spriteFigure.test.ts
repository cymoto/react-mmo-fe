import { describe, expect, it } from 'vitest'
import { rowPositionY } from '../SpriteFigure'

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
