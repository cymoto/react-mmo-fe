import { describe, expect, it } from 'vitest'
import { buildingHelpText, percentCut } from '../buildingHelp'
import { testVillage } from '../../../../map/tests/testMap'
import { buildingPreview } from '../buildingPreview'

describe('percentCut', () => {
  it('turns the share kept into the whole percent taken away', () => {
    expect(percentCut(0.9)).toBe(10)
    expect(percentCut(0.75)).toBe(25)
    expect(percentCut(1)).toBe(0)
  })
})

describe('buildingHelpText', () => {
  it('says what a stable does, with the numbers from the config', () => {
    expect(buildingHelpText('stable')).toBe("Each one makes this village's convoys 10% faster (never under 10 minutes)")
  })

  it('says what a garrison does', () => {
    expect(buildingHelpText('garrison')).toMatch(/^Hires troops to guard the village/)
  })

  it('says what a hospital and a community center do, with the numbers from the config', () => {
    expect(buildingHelpText('hospital')).toBe('Each one makes a sickness here 5% less likely (counts up to 10)')
    expect(buildingHelpText('communityCenter')).toBe('Each one makes a festival here 5% more likely (counts up to 10)')
  })

  it('has nothing for a building that makes something (its card says what it makes)', () => {
    expect(buildingHelpText('copperMine')).toBeUndefined()
  })
})

describe('buildingPreview', () => {
  it('shows nothing for a garrison (a village has only one; its own panel shows the raid chances)', () => {
    expect(buildingPreview(testVillage(), 'garrison')).toBeNull()
  })

  it('shows a stable’s convoy trip time now and with one more', () => {
    // 90 minutes with no stable; one stable keeps 90% of it, so 81 minutes.
    expect(buildingPreview(testVillage(), 'stable')).toBe('Convoy trip now: 1 hour 30 minutes. With one more: 1 hour 21 minutes.')
  })

  it('says when another stable can’t make convoys any faster', () => {
    expect(buildingPreview(testVillage({ stable: 40 }), 'stable')).toBe('Convoy trip now: 10 minutes. That’s as fast as convoys go.')
  })

  it('shows nothing for a building that makes things', () => {
    expect(buildingPreview(testVillage(), 'copperMine')).toBeNull()
  })
})
