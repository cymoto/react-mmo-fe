import { describe, expect, it } from 'vitest'
import { customBackgroundUrl, screenBackgroundUrl } from '../screenBackgrounds'
import { SCREENS } from '../../tabs/tabLayout'

describe('screenBackgroundUrl', () => {
  it("is the drawn scene, named after the screen, when there's no custom one", () => {
    expect(screenBackgroundUrl('Inn', new Set())).toBe('/art/backgrounds/inn.svg')
    expect(screenBackgroundUrl('Magic Academy', new Set())).toBe('/art/backgrounds/magic-academy.svg')
  })

  it('uses a hand-drawn PNG from the custom folder when there is one', () => {
    const custom = new Set(['/art/backgrounds/custom/barracks.png'])
    expect(screenBackgroundUrl('Barracks', custom)).toBe('/art/backgrounds/custom/barracks.png')
    expect(screenBackgroundUrl('Inn', custom)).toBe('/art/backgrounds/inn.svg')
  })

  it('names every screen’s custom file the same way', () => {
    expect(SCREENS.map(customBackgroundUrl)).toContain('/art/backgrounds/custom/magic-academy.png')
  })
})
