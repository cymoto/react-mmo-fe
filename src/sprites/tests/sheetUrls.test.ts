import { describe, expect, it } from 'vitest'
import { customSheetUrl, effectSheetUrl, placeholderSheetUrl, spriteSheetUrl } from '../sheetUrls'

describe('placeholder and custom sheet urls', () => {
  it('puts the body sheet at the top of the sprites folder', () => {
    expect(placeholderSheetUrl('body')).toBe('/art/sprites/body.png')
    expect(customSheetUrl('body')).toBe('/art/sprites/custom/body.png')
  })

  it('puts armor, weapon and enemy sheets in their own folders', () => {
    expect(placeholderSheetUrl('armor', 'plate-armor')).toBe('/art/sprites/armor/plate-armor.png')
    expect(placeholderSheetUrl('weapons', 'short-sword')).toBe('/art/sprites/weapons/short-sword.png')
    expect(placeholderSheetUrl('enemies', 'skeleton')).toBe('/art/sprites/enemies/skeleton.png')
    expect(customSheetUrl('armor', 'plate-armor')).toBe('/art/sprites/custom/armor/plate-armor.png')
  })
})

describe('tiered gear sheet urls', () => {
  it('puts a tiered weapon or hero armor sheet in a tiers/ folder beside its Copper sheet, named id@tier', () => {
    expect(placeholderSheetUrl('weapons', 'short-sword@sapphire')).toBe('/art/sprites/weapons/tiers/short-sword@sapphire.png')
    expect(placeholderSheetUrl('heroArmor', 'plate-armor@redDiamond')).toBe('/art/sprites/hero-armor/tiers/plate-armor@redDiamond.png')
    expect(customSheetUrl('weapons', 'dagger@gold')).toBe('/art/sprites/custom/weapons/tiers/dagger@gold.png')
  })

  it('keeps a Copper item (no @) at its plain path', () => {
    expect(placeholderSheetUrl('weapons', 'dagger')).toBe('/art/sprites/weapons/dagger.png')
  })
})

describe('spriteSheetUrl', () => {
  const custom = new Set(['/art/sprites/custom/armor/plate-armor.png', '/art/sprites/custom/body.png'])

  it('uses the custom sheet when one was dropped in', () => {
    expect(spriteSheetUrl('armor', 'plate-armor', custom)).toBe('/art/sprites/custom/armor/plate-armor.png')
    expect(spriteSheetUrl('body', undefined, custom)).toBe('/art/sprites/custom/body.png')
  })

  it('falls back to the placeholder when there is no custom sheet', () => {
    expect(spriteSheetUrl('weapons', 'short-sword', custom)).toBe('/art/sprites/weapons/short-sword.png')
    expect(spriteSheetUrl('body', undefined, new Set())).toBe('/art/sprites/body.png')
  })

  it("doesn't mix up a custom sheet of one kind with the same id of another kind", () => {
    const swordAsArmor = new Set(['/art/sprites/custom/armor/short-sword.png'])
    expect(spriteSheetUrl('weapons', 'short-sword', swordAsArmor)).toBe('/art/sprites/weapons/short-sword.png')
  })

  it('needs an id for every kind but the body', () => {
    expect(() => spriteSheetUrl('armor', undefined, custom)).toThrow(/needs an id/)
  })
})

describe('effect sheets', () => {
  it('puts effect sheets in their own folder', () => {
    expect(effectSheetUrl('arrow', new Set())).toBe('/art/sprites/effects/arrow.png')
  })

  it('uses a custom effect sheet when one was dropped in', () => {
    const custom = new Set(['/art/sprites/custom/effects/arrow.png'])
    expect(effectSheetUrl('arrow', custom)).toBe('/art/sprites/custom/effects/arrow.png')
    expect(effectSheetUrl('fireball', custom)).toBe('/art/sprites/effects/fireball.png')
  })

  it('needs an effect id', () => {
    expect(() => placeholderSheetUrl('effects')).toThrow(/needs an id/)
  })
})
