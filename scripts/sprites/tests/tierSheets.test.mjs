import { describe, expect, it } from 'vitest'
import { tierSheets } from '../tierSheets.mjs'

// A small layout like public/art/sprites/layout.json, with two tiers above Copper.
const LAYOUT = { tiers: ['bronze', 'sapphire'], tieredWeapons: ['dagger'], tieredHeroArmor: ['plate-armor', 'mage-robe'] }

describe('tierSheets', () => {
  it('lists one sheet per tier above Copper for every tiered weapon and hero armor, in a tiers/ folder', () => {
    expect(tierSheets(LAYOUT).map((sheet) => sheet.path)).toEqual([
      'weapons/tiers/dagger@bronze.png',
      'weapons/tiers/dagger@sapphire.png',
      'hero-armor/tiers/plate-armor@bronze.png',
      'hero-armor/tiers/plate-armor@sapphire.png',
      'hero-armor/tiers/mage-robe@bronze.png',
      'hero-armor/tiers/mage-robe@sapphire.png',
    ])
  })

  it('says which item and tier each sheet is', () => {
    expect(tierSheets(LAYOUT)[1]).toEqual({ folder: 'weapons', base: 'dagger', tier: 'sapphire', id: 'dagger@sapphire', path: 'weapons/tiers/dagger@sapphire.png' })
  })

  it('lists none for an older layout with no tiers', () => {
    expect(tierSheets({})).toEqual([])
  })
})
