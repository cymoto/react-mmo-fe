import { describe, expect, it } from 'vitest'
import { SPELL_IDS } from '../../../battle/magic/spells'
import { GEAR_IDS, gearInTier, tiersOf } from '../../../gear/gear'
import { BANDIT_ARMOR_IDS } from '../../../config/banditArmor'
import { TROOP_OUTFIT_IDS } from '../../../config/troopOutfits'
import { BOSS_PICTURES, BOSS_WEAPON_ART, ENEMIES } from '../../../config/enemies'
import eventsFile from '../../../quests/story/data/events.json'
import { MONEY_TIERS } from '../../../config/money'
import { AMULET_TIERS } from '../../../gear/amulets'
import { ITEM_IDS } from '../../../items/items'
import { MAP_ART, amuletArt, itemArt, gemArt, banditArmorArt, troopOutfitArt, enemyArt, enemyWeaponArt, eventArt, gearArt, spellArt, structureArt } from '../art'

/**
 * Every picture in public/art, as site paths like "/art/gear/dagger.svg".
 * import.meta.glob is a Vite feature that lists files matching a pattern.
 */
const PICTURES = Object.keys(import.meta.glob('../../../../public/art/**/*.{svg,png}')).map((path) => path.replace('../../../../public', ''))

// A new item or spell needs a picture too: add it to its drawing script in scripts/ and run the script.
describe('art', () => {
  it.each(GEAR_IDS)('has a picture for the %s', (id) => {
    expect(PICTURES).toContain(gearArt(id))
  })

  // Each tier has a picture of its own (n's tier art plan: only the tips and edges, trim and gems change).
  // Copper keeps the plain file name; the other tiers sit in gear/tiers/, named <id>@<tier>.
  it('keeps the plain file for Copper and puts every other tier in tiers/', () => {
    expect(gearArt('short-sword')).toBe('/art/gear/short-sword.svg')
    expect(gearArt('plate-armor@sapphire')).toBe('/art/gear/tiers/plate-armor@sapphire.svg')
  })

  // Every tier of every tiered weapon and armor, drawn by scripts/draw-weapon-art.mjs and scripts/draw-armor-art.mjs.
  it.each(GEAR_IDS.flatMap((base) => tiersOf(base).map((tier) => gearInTier(base, tier))))('has a picture for %s', (id) => {
    expect(PICTURES).toContain(gearArt(id))
  })

  // Amulets are drawn by scripts/draw-amulet-art.mjs: one shop picture per tier.
  it.each(AMULET_TIERS)('has a picture for the %s amulet', (tier) => {
    expect(PICTURES).toContain(amuletArt(tier))
  })

  // The Bazaar's usable items (the potion) are 16 x 16 letter grids in scripts/gear-art/items.mjs, drawn by scripts/draw-gear-art.mjs.
  it.each(ITEM_IDS)('has a picture for the %s item', (item) => {
    expect(PICTURES).toContain(itemArt(item))
  })

  // Bandit armor is never sold, so its pictures sit in their own folder (drawn by scripts/draw-armor-art.mjs too).
  it.each(BANDIT_ARMOR_IDS)('has a picture for the %s bandit armor', (id) => {
    expect(PICTURES).toContain(banditArmorArt(id))
  })

  // Troop outfits (the pirate's garb) aren't sold either, so they sit in a folder of their own too.
  it.each(TROOP_OUTFIT_IDS)('has a picture for the %s troop outfit', (id) => {
    expect(PICTURES).toContain(troopOutfitArt(id))
  })

  // The event pictures are Quest's scene pictures (96 x 54 PNGs), copied into public/art/events/.
  it.each(eventsFile.events.map((event) => [event.id, event.image]))('has a picture for the %s event', (_id, image) => {
    expect(PICTURES).toContain(eventArt(image))
  })

  // The gems (onyx and up) are drawn by scripts/draw-money-art.mjs; the four coins are CSS dots, with no picture.
  it.each(MONEY_TIERS.filter((tier) => tier.kind === 'gem').map((tier) => tier.id))('has a picture for the %s gem', (id) => {
    expect(PICTURES).toContain(gemArt(id))
  })

  it.each(SPELL_IDS)('has a picture for %s', (id) => {
    expect(PICTURES).toContain(spellArt(id))
  })

  // A new enemy needs a picture in scripts/draw-enemy-art.mjs, and its weapon one in scripts/draw-weapon-art.mjs.
  it.each([...Object.keys(ENEMIES), 'boss', ...Object.values(BOSS_PICTURES)])('has a picture for the %s enemy, and for its weapon if it has one', (kind) => {
    expect(PICTURES).toContain(enemyArt(kind))
    const weapon = enemyWeaponArt(kind)
    if (weapon) expect(PICTURES).toContain(weapon)
  })

  // The convoy's cart and the gate doors are drawn by scripts/draw-fight-art.mjs; the wall and gateway are grid tiles.
  it.each(['cart', 'door'] as const)('has a picture for the %s', (kind) => {
    expect(PICTURES).toContain(structureArt(kind))
  })

  it.each(['rampart', 'gate'])('has a grid tile for the village %s', (tile) => {
    expect(PICTURES).toContain(`/art/tiles/${tile}.svg`)
  })

  it.each(['deck', 'mast'])('has a grid tile for a ship’s %s (boarding battles)', (tile) => {
    expect(PICTURES).toContain(`/art/tiles/${tile}.svg`)
  })

  it('gives the boss its own weapon', () => {
    expect(enemyWeaponArt('boss')).toBe(`/art/${BOSS_WEAPON_ART}.svg`)
  })

  // The world map's pictures (castle, villages, convoys, the port town and the shore) are drawn by scripts/draw-map-art.mjs.
  it.each(Object.entries(MAP_ART))('has the map picture %s', (_name, path) => {
    expect(PICTURES).toContain(path)
  })
})
