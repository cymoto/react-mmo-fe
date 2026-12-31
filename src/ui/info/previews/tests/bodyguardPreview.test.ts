import { describe, expect, it } from 'vitest'
import { abilityLines } from '../uniqueHeroPreview'

describe('Penelope’s Bodyguard in the Unique heroes preview', () => {
  it('has a line saying what Bodyguard does', () => {
    const line = abilityLines('penelope').find((one) => one.startsWith('Bodyguard:'))
    expect(line).toContain('next to her')
    expect(line).toContain('until the start of your next turn')
    expect(line).toContain('instead of attacking')
  })

  it('the others have none', () => {
    expect(abilityLines('noelani').some((one) => one.startsWith('Bodyguard'))).toBe(false)
  })
})
