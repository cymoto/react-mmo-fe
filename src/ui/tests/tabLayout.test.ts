import { describe, expect, it } from 'vitest'
import { CORNER_TABS, SCREENS, TAB_LAYOUT, tabIconUrl } from '../tabLayout'

describe('TAB_LAYOUT', () => {
  it('puts Barracks, Armory, Magic Academy and Temple together under Unit management', () => {
    const group = TAB_LAYOUT.find((item) => typeof item !== 'string')
    expect(group).toEqual({ group: 'Unit management', screens: ['Barracks', 'Armory', 'Magic Academy', 'Temple'] })
  })

  it('puts Quests and Mail right after the Inn', () => {
    expect(TAB_LAYOUT.slice(2, 5)).toEqual(['Inn', 'Quests', 'Mail'])
  })

  it('keeps Info and Settings out of the main row, in the top right corner', () => {
    expect(CORNER_TABS).toEqual(['Info', 'Settings'])
    expect(TAB_LAYOUT).not.toContain('Info')
    expect(TAB_LAYOUT).not.toContain('Settings')
  })

  it('lists every screen once, the main row first, then the corner', () => {
    expect(SCREENS).toEqual(['Home', 'Map', 'Inn', 'Quests', 'Mail', 'Barracks', 'Armory', 'Magic Academy', 'Temple', 'Info', 'Settings'])
  })
})

describe('tabIconUrl', () => {
  it("is the tab's name in lower case with dashes, in /art/tabs", () => {
    expect(tabIconUrl('Home')).toBe('/art/tabs/home.svg')
    expect(tabIconUrl('Magic Academy')).toBe('/art/tabs/magic-academy.svg')
    expect(tabIconUrl('Unit management')).toBe('/art/tabs/unit-management.svg')
  })
})
