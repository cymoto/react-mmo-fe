import { describe, expect, it } from 'vitest'
import { SPRITE_LAYOUT, spriteFrameStyle, spriteSheetUrl } from '../sprites'
import { BANDIT_ARMOR_IDS } from '../../../config/banditArmor'
import { TROOP_OUTFIT_IDS } from '../../../config/troopOutfits'
import { ARMOR } from '../../../config/armor'
import { allHairSheetIds, allHeroBodySheetIds } from '../../../sprites/heroLookSheets'
import { GEAR_IDS, GEAR_TIER_IDS, gearInfo, gearInTier, tiersOf, type GearId } from '../../../gear/gear'
import { heroLayers, spriteLayersFor } from '../../../sprites/unitSprites'
import { DEFAULT_HERO_LOOK } from '../../../heroes/heroLook'
import { makeTestUnit } from '../../../battle/tests/testUnit'

/** Every PNG under public/art/sprites, as site paths like "/art/sprites/body.png" (import.meta.glob lists files at build time). */
const SHEETS = new Set(Object.keys(import.meta.glob('../../../../public/art/sprites/**/*.png')).map((path) => path.replace('../../../../public', '')))

/** The ids layout.json lists for a kind (weapons are listed as { id, row }). */
const idsOf = (list: (string | { id: string })[]) => list.map((entry) => (typeof entry === 'string' ? entry : entry.id))

/** The sheet urls (whichever wins, custom or placeholder) that aren't a real file under public/art/sprites. */
const missingSheets = (kind: Parameters<typeof spriteSheetUrl>[0], ids: readonly (string | undefined)[]): string[] => {
  return ids.map((id) => spriteSheetUrl(kind, id)).filter((url) => !SHEETS.has(url))
}

/** Every sprite sheet layer a tiered weapon or armor uses, on a hero and on a troop (a guard in plate with a musket). */
const tieredGearLayers = (item: GearId) => {
  const slot = gearInfo(item).slot
  const onHero = heroLayers(DEFAULT_HERO_LOOK, slot === 'armor' ? item : null, slot === 'weapon' ? item : null)
  const troop = makeTestUnit({ kind: 'guard', outfit: { armor: 'plate-armor', weapon: 'musket' }, weapon: slot === 'weapon' ? item : 'musket' })
  return [...onHero, ...spriteLayersFor(troop, slot === 'armor' ? item : null)]
}

// Whichever sheet wins (custom or placeholder), it has to be a file that's really there.
// Each row lists every missing sheet of its kind at once.
describe('sprites', () => {
  it.each([
    ['the body', 'body', [undefined]],
    ['every armor in layout.json', 'armor', idsOf(SPRITE_LAYOUT.armor)],
    ['every weapon in layout.json', 'weapons', idsOf(SPRITE_LAYOUT.weapons)],
    ['every enemy in layout.json', 'enemies', idsOf(SPRITE_LAYOUT.enemies)],
    // Heroes have their own looks (src/config/heroLooks.ts): a bald body per gender and skin, hair per style and color,
    ['every hero body', 'body', allHeroBodySheetIds()],
    ['every hair style and color', 'hair', allHairSheetIds()],
    // and every armor sold in the armory drawn with no helmet or hood (scripts/draw-sprite-sheets.mjs draws them all).
    ['every armory armor on a hero (no head cover)', 'heroArmor', Object.keys(ARMOR)],
  ] as const)('finds a sheet for %s', (_what, kind, ids) => {
    expect(missingSheets(kind, ids)).toEqual([])
  })

  // Bandits and troops in an outfit of their own (the pirate) are drawn with the hero layers, so each needs an armor
  // sheet listed in layout.json (scripts/sprites/armor/bandit-*.mjs and pirate-garb.mjs). The sheet itself is checked above.
  it('lists an armor sheet for every bandit armor and troop outfit', () => {
    const listed = idsOf(SPRITE_LAYOUT.armor)
    expect([...BANDIT_ARMOR_IDS, ...TROOP_OUTFIT_IDS].filter((id) => !listed.includes(id))).toEqual([])
  })

  it('lists every hero body, every hair sheet and every armory armor in layout.json', () => {
    expect(SPRITE_LAYOUT.bodies).toEqual(allHeroBodySheetIds())
    expect(SPRITE_LAYOUT.hair).toEqual(allHairSheetIds())
    expect([...SPRITE_LAYOUT.heroArmor].sort()).toEqual(Object.keys(ARMOR).sort())
  })

  // Tiered gear ("plate-armor@sapphire") is drawn from that tier's own sheet (see gearLayer in src/sprites/unitSprites.ts;
  // a troop's helmeted armor uses its plain sheet), so every tier of every weapon and armor finds a real sheet, on a hero and on a troop.
  it.each(GEAR_TIER_IDS)('finds the hero and troop sheets for %s tier gear', (tier) => {
    const items = GEAR_IDS.filter((id) => tiersOf(id).includes(tier)).map((base) => gearInTier(base, tier))
    const urls = items.flatMap(tieredGearLayers).map((layer) => spriteSheetUrl(layer.kind, layer.id))
    expect(urls.filter((url) => !SHEETS.has(url))).toEqual([])
  })

  it('cuts frames with the real layout', () => {
    expect(spriteFrameStyle('enemies', 'attack', 0).height).toBe(SPRITE_LAYOUT.frame)
  })
})
