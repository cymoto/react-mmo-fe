import { describe, expect, it } from 'vitest'
import { CORNER_TABS, cornerTabsFor, SCREENS, TAB_LAYOUT, tabIconUrl } from '../tabLayout'
import { tabLabel } from '../tabLabel'

describe('TAB_LAYOUT', () => {
  it('puts Barracks, Armory, Bazaar, Magic Academy and Temple together under Unit management', () => {
    const group = TAB_LAYOUT.find((item) => typeof item !== 'string')
    expect(group).toEqual({ group: 'Unit management', screens: ['Barracks', 'Armory', 'Bazaar', 'Magic Academy', 'Temple'] })
  })

  it('puts Quests, Expeditions and Mail right after the Inn', () => {
    expect(TAB_LAYOUT.slice(2, 6)).toEqual(['Inn', 'Quests', 'Expeditions', 'Mail'])
  })

  it('keeps Info and Settings out of the main row, in the top right corner', () => {
    expect(CORNER_TABS).toEqual(['Info', 'Settings'])
    expect(TAB_LAYOUT).not.toContain('Info')
    expect(TAB_LAYOUT).not.toContain('Settings')
  })

  it('lists every screen once, the main row first, then the corner', () => {
    expect(SCREENS).toEqual(['Home', 'Map', 'Inn', 'Quests', 'Expeditions', 'Mail', 'Barracks', 'Armory', 'Bazaar', 'Magic Academy', 'Temple', 'Info', 'Settings', 'Admin'])
  })
})

describe('cornerTabsFor', () => {
  it('adds the Admin tab to the corner only for the admin', () => {
    expect(cornerTabsFor(false)).toEqual(['Info', 'Settings'])
    expect(cornerTabsFor(true)).toEqual(['Info', 'Settings', 'Admin'])
  })
})

describe('tabIconUrl', () => {
  it("is the tab's name in lower case with dashes, in /art/tabs", () => {
    expect(tabIconUrl('Home')).toBe('/art/tabs/home.svg')
    expect(tabIconUrl('Magic Academy')).toBe('/art/tabs/magic-academy.svg')
    expect(tabIconUrl('Expeditions')).toBe('/art/tabs/expeditions.svg')
    expect(tabIconUrl('Unit management')).toBe('/art/tabs/unit-management.svg')
  })
})

describe('tabLabel', () => {
  it('shows the unread count on the Mail tab', () => {
    expect(tabLabel('Mail', 2)).toBe('Mail (2)')
  })

  it('shows plain names otherwise', () => {
    expect(tabLabel('Mail', 0)).toBe('Mail')
    expect(tabLabel('Home', 5)).toBe('Home')
  })
})
