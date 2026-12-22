import { describe, expect, it } from 'vitest'
import { testVillage } from '../../../map/tests/testMap'
import { buildingPreview } from '../buildingPreview'

describe('buildingPreview', () => {
  it('shows a garrison’s raid chances now and with one more', () => {
    // 10% each with no garrison; one garrison keeps 80% of it, so 8%.
    expect(buildingPreview(testVillage(), 'garrison')).toBe('Raid chance now: 10% on the village, 10% per convoy. With one more: 8% and 8%.')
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
