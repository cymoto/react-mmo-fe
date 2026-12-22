import { describe, expect, it } from 'vitest'
import { tabLabel } from '../tabLabel'

describe('tabLabel', () => {
  it('shows the unread count on the Mail tab', () => {
    expect(tabLabel('Mail', 2)).toBe('Mail (2)')
  })

  it('shows plain names otherwise', () => {
    expect(tabLabel('Mail', 0)).toBe('Mail')
    expect(tabLabel('Home', 5)).toBe('Home')
  })
})
