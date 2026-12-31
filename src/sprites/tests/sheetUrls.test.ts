import { describe, expect, it } from 'vitest'
import { customSheetUrl, effectSheetUrl, placeholderSheetUrl, spriteSheetUrl } from '../sheetUrls'

describe('placeholder and custom sheet urls', () => {
  // The body sheet sits at the top of the sprites folder (or, for a hero look, in body/ by its id);
  // armor, weapon, enemy, hair, hero armor, unique hero and effect sheets go in their own folders. A tiered
  // weapon or hero armor sheet goes in a tiers/ folder beside its Copper sheet, named id@tier,
  // and a Copper item (no @) keeps its plain path. Custom sheets mirror this under custom/.
  it.each([
    [placeholderSheetUrl('body'), '/art/sprites/body.png'],
    [customSheetUrl('body'), '/art/sprites/custom/body.png'],
    [placeholderSheetUrl('body', 'female-tan'), '/art/sprites/body/female-tan.png'],
    [customSheetUrl('body', 'female-tan'), '/art/sprites/custom/body/female-tan.png'],
    [placeholderSheetUrl('armor', 'plate-armor'), '/art/sprites/armor/plate-armor.png'],
    [customSheetUrl('armor', 'plate-armor'), '/art/sprites/custom/armor/plate-armor.png'],
    [placeholderSheetUrl('weapons', 'short-sword'), '/art/sprites/weapons/short-sword.png'],
    [placeholderSheetUrl('enemies', 'skeleton'), '/art/sprites/enemies/skeleton.png'],
    [placeholderSheetUrl('hair', 'bob-teal'), '/art/sprites/hair/bob-teal.png'],
    [placeholderSheetUrl('heroArmor', 'plate-armor'), '/art/sprites/hero-armor/plate-armor.png'],
    [customSheetUrl('heroArmor', 'plate-armor'), '/art/sprites/custom/hero-armor/plate-armor.png'],
    [placeholderSheetUrl('weapons', 'short-sword@sapphire'), '/art/sprites/weapons/tiers/short-sword@sapphire.png'],
    [placeholderSheetUrl('heroArmor', 'plate-armor@redDiamond'), '/art/sprites/hero-armor/tiers/plate-armor@redDiamond.png'],
    [customSheetUrl('weapons', 'dagger@gold'), '/art/sprites/custom/weapons/tiers/dagger@gold.png'],
    [placeholderSheetUrl('weapons', 'dagger'), '/art/sprites/weapons/dagger.png'],
    // A unique hero's standing sheet, and her battle sheet beside it (Noelani on her horse).
    [placeholderSheetUrl('unique', 'noelani'), '/art/sprites/unique/noelani.png'],
    [customSheetUrl('unique', 'noelani'), '/art/sprites/custom/unique/noelani.png'],
    [placeholderSheetUrl('unique', 'noelani-mounted'), '/art/sprites/unique/noelani-mounted.png'],
    [customSheetUrl('unique', 'noelani-mounted'), '/art/sprites/custom/unique/noelani-mounted.png'],
  ])('builds %s', (url, expected) => {
    expect(url).toBe(expected)
  })

  it('needs an id for every kind but the body', () => {
    for (const kind of ['hair', 'heroArmor', 'effects'] as const) expect(() => placeholderSheetUrl(kind)).toThrow(/needs an id/)
  })
})

describe('spriteSheetUrl', () => {
  const custom = new Set([
    '/art/sprites/custom/armor/plate-armor.png',
    '/art/sprites/custom/body.png',
    '/art/sprites/custom/body/male-pale.png',
    '/art/sprites/custom/hair/long-pink.png',
    '/art/sprites/custom/hero-armor/chain-mail.png',
  ])

  it('uses the custom sheet when one was dropped in', () => {
    expect(spriteSheetUrl('armor', 'plate-armor', custom)).toBe('/art/sprites/custom/armor/plate-armor.png')
    expect(spriteSheetUrl('body', undefined, custom)).toBe('/art/sprites/custom/body.png')
    expect(spriteSheetUrl('body', 'male-pale', custom)).toBe('/art/sprites/custom/body/male-pale.png')
    expect(spriteSheetUrl('hair', 'long-pink', custom)).toBe('/art/sprites/custom/hair/long-pink.png')
    expect(spriteSheetUrl('heroArmor', 'chain-mail', custom)).toBe('/art/sprites/custom/hero-armor/chain-mail.png')
  })

  it('falls back to the placeholder when there is no custom sheet', () => {
    expect(spriteSheetUrl('weapons', 'short-sword', custom)).toBe('/art/sprites/weapons/short-sword.png')
    expect(spriteSheetUrl('body', undefined, new Set())).toBe('/art/sprites/body.png')
    expect(spriteSheetUrl('body', 'male-tan', custom)).toBe('/art/sprites/body/male-tan.png')
  })

  it("doesn't mix up a custom sheet of one kind with the same id of another kind", () => {
    const swordAsArmor = new Set(['/art/sprites/custom/armor/short-sword.png'])
    expect(spriteSheetUrl('weapons', 'short-sword', swordAsArmor)).toBe('/art/sprites/weapons/short-sword.png')
    // A troops' armor sheet with the same id as a hero armor sheet is a different sheet.
    expect(spriteSheetUrl('armor', 'chain-mail', custom)).toBe('/art/sprites/armor/chain-mail.png')
  })

  it('needs an id for every kind but the body', () => {
    expect(() => spriteSheetUrl('armor', undefined, custom)).toThrow(/needs an id/)
  })
})

describe('effect sheets', () => {
  it('puts effect sheets in their own folder, or uses a custom one when it was dropped in', () => {
    expect(effectSheetUrl('arrow', new Set())).toBe('/art/sprites/effects/arrow.png')
    const custom = new Set(['/art/sprites/custom/effects/arrow.png'])
    expect(effectSheetUrl('arrow', custom)).toBe('/art/sprites/custom/effects/arrow.png')
    expect(effectSheetUrl('fireball', custom)).toBe('/art/sprites/effects/fireball.png')
  })
})
