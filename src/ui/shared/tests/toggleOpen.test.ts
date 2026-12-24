import { describe, expect, it } from 'vitest'
import { toggleOpen } from '../toggleOpen'

describe('toggleOpen', () => {
  it('opens what was clicked when nothing is open', () => {
    expect(toggleOpen(null, 'v1')).toBe('v1')
  })

  it('switches to what was clicked when something else is open', () => {
    expect(toggleOpen('v1', 'v2')).toBe('v2')
  })

  it('closes what is open when it is clicked again', () => {
    expect(toggleOpen('v1', 'v1')).toBeNull()
  })
})
