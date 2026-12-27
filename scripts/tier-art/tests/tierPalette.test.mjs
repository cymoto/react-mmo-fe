// Checks the shared tier colours stay in step with the game's own list.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { TIER_COLORS, TIER_IDS, isGemTier, tieredName, tierFolder } from '../tierPalette.mjs'

describe('tier palette', () => {
  it('has the same colours as src/config/gearTiers.ts', () => {
    const config = readFileSync(new URL('../../../src/config/gearTiers.ts', import.meta.url), 'utf8')
    for (const tier of TIER_IDS) expect(config).toContain(`${tier}: '${TIER_COLORS[tier]}'`)
  })

  it('has 19 tiers, the first four metals', () => {
    expect(TIER_IDS).toHaveLength(19)
    expect(TIER_IDS.filter(isGemTier)).toHaveLength(15)
  })

  it('keeps Copper at the old file name and puts other tiers in tiers/', () => {
    expect(tieredName('dagger', 'copper')).toBe('dagger')
    expect(tierFolder('copper')).toBe('')
    expect(tieredName('dagger', 'ruby')).toBe('dagger@ruby')
    expect(tierFolder('ruby')).toBe('tiers')
  })
})
