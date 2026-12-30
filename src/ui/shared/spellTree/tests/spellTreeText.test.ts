import { describe, expect, it } from 'vitest'
import { lockedNote, stepStatusText, unlockLabel } from '../spellTreeText'

describe('unlockLabel', () => {
  it('says the price and the supply it takes', () => {
    expect(unlockLabel('greater-heal')).toBe('Unlock for 300 reverence')
    expect(unlockLabel('lightning-bolt')).toBe('Unlock for 100 magic crystals')
  })
})

describe('lockedNote', () => {
  it('names the step that has to be unlocked first', () => {
    expect(lockedNote('revive')).toBe('Unlock Greater Heal first')
    expect(lockedNote('barrier')).toBe('Unlock Haste first')
  })
})

describe('stepStatusText', () => {
  it('has a word for each state', () => {
    expect(stepStatusText('unlocked')).toBe('Unlocked')
    expect(stepStatusText('unlockable')).toBe('Ready to unlock')
    expect(stepStatusText('locked')).toBe('Locked')
  })
})
