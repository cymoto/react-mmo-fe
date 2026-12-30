import { describe, expect, it } from 'vitest'
import { isFirstPressOf } from '../useWindowKeyDown'

describe('isFirstPressOf', () => {
  it('is true for the key pressed', () => {
    expect(isFirstPressOf(' ', { key: ' ', repeat: false })).toBe(true)
  })

  it('is false for another key, or the extra presses a held-down key sends', () => {
    expect(isFirstPressOf(' ', { key: 'Enter', repeat: false })).toBe(false)
    expect(isFirstPressOf(' ', { key: ' ', repeat: true })).toBe(false)
  })
})
