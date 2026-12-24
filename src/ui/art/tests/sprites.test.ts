import { describe, expect, it } from 'vitest'
import { SPRITE_LAYOUT, spriteFrameStyle, spriteSheetUrl } from '../sprites'
import { BANDIT_ARMOR_IDS } from '../../../config/banditArmor'
import { TROOP_OUTFIT_IDS } from '../../../config/troopOutfits'

/** Every PNG under public/art/sprites, as site paths like "/art/sprites/body.png" (import.meta.glob lists files at build time). */
const SHEETS = Object.keys(import.meta.glob('../../../../public/art/sprites/**/*.png')).map((path) => path.replace('../../../../public', ''))

/** The ids layout.json lists for a kind (weapons are listed as { id, row }). */
const idsOf = (list: (string | { id: string })[]) => list.map((entry) => (typeof entry === 'string' ? entry : entry.id))

// Whichever sheet wins (custom or placeholder), it has to be a file that's really there.
describe('sprites', () => {
  it('finds a sheet for the body', () => {
    expect(SHEETS).toContain(spriteSheetUrl('body'))
  })

  it.each(idsOf(SPRITE_LAYOUT.armor))('finds a sheet for the %s armor', (id) => {
    expect(SHEETS).toContain(spriteSheetUrl('armor', id))
  })

  // Bandits are drawn with the hero layers, so each bandit armor needs an armor sheet (scripts/sprites/armor/bandit-*.mjs).
  it.each(BANDIT_ARMOR_IDS)('has an armor sheet for the %s bandit armor', (id) => {
    expect(idsOf(SPRITE_LAYOUT.armor)).toContain(id)
    expect(SHEETS).toContain(spriteSheetUrl('armor', id))
  })

  // Troops in an outfit of their own (the pirate) are drawn with the hero layers too (scripts/sprites/armor/pirate-garb.mjs).
  it.each(TROOP_OUTFIT_IDS)('has an armor sheet for the %s troop outfit', (id) => {
    expect(idsOf(SPRITE_LAYOUT.armor)).toContain(id)
    expect(SHEETS).toContain(spriteSheetUrl('armor', id))
  })

  it.each(idsOf(SPRITE_LAYOUT.weapons))('finds a sheet for the %s weapon', (id) => {
    expect(SHEETS).toContain(spriteSheetUrl('weapons', id))
  })

  it.each(idsOf(SPRITE_LAYOUT.enemies))('finds a sheet for the %s enemy', (id) => {
    expect(SHEETS).toContain(spriteSheetUrl('enemies', id))
  })

  it('cuts frames with the real layout', () => {
    expect(spriteFrameStyle('enemies', 'attack', 0).height).toBe(SPRITE_LAYOUT.frame)
  })
})
