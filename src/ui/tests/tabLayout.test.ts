import { describe, expect, it } from 'vitest'
import { SCREENS, TAB_LAYOUT, tabIconUrl } from '../tabLayout'

describe('TAB_LAYOUT', () => {
  it('puts Barracks, Armory, Magic Academy and Temple together under Unit management', () => {
    const group = TAB_LAYOUT.find((item) => typeof item !== 'string')
    expect(group).toEqual({ group: 'Unit management', screens: ['Barracks', 'Armory', 'Magic Academy', 'Temple'] })
  })

  it('lists every screen once, in the order the tabs show', () => {
    expect(SCREENS).toEqual(['Home', 'Map', 'Inn', 'Barracks', 'Armory', 'Magic Academy', 'Temple', 'Quests', 'Mail', 'Info', 'Settings'])
  })
})

describe('tabIconUrl', () => {
  it("is the tab's name in lower case with dashes, in /art/tabs", () => {
    expect(tabIconUrl('Home')).toBe('/art/tabs/home.svg')
    expect(tabIconUrl('Magic Academy')).toBe('/art/tabs/magic-academy.svg')
    expect(tabIconUrl('Unit management')).toBe('/art/tabs/unit-management.svg')
  })
})
