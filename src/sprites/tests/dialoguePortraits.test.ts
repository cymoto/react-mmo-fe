import { describe, expect, it } from 'vitest'
import { DIALOGUE_PORTRAIT_SIZE, customPortraitUrl, dialoguePortraitUrl, isPortraitMirrored, placeholderPortraitUrl } from '../dialoguePortraits'

describe('dialogue portraits', () => {
  it('are 96 x 144 pictures in public/art/portraits/', () => {
    expect(DIALOGUE_PORTRAIT_SIZE).toEqual({ width: 96, height: 144 })
    expect(placeholderPortraitUrl('noelani')).toBe('/art/portraits/noelani.png')
    expect(customPortraitUrl('noelani')).toBe('/art/portraits/custom/noelani.png')
  })

  it('uses a hand-drawn portrait when there is one', () => {
    expect(dialoguePortraitUrl('noelani', new Set())).toBe('/art/portraits/noelani.png')
    expect(dialoguePortraitUrl('noelani', new Set(['/art/portraits/custom/noelani.png']))).toBe('/art/portraits/custom/noelani.png')
  })

  it('is drawn facing right (for the left side of the screen), and mirrored on the right side so it faces the middle', () => {
    expect(isPortraitMirrored('left')).toBe(false)
    expect(isPortraitMirrored('right')).toBe(true)
  })
})
