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
const PICTURES = new Set(Object.keys(import.meta.glob('../../../../public/art/**/*.{svg,png}')).map((path) => path.replace('../../../../public', '')))

/** The paths in the list that have no file in public/art (empty when every picture is there). */
const missing = (paths: readonly string[]): string[] => {
  return paths.filter((path) => !PICTURES.has(path))
}

/** Every enemy picture name: each enemy kind, the plain boss, and each boss's own picture. */
const ENEMY_PICTURE_KINDS = [...Object.keys(ENEMIES), 'boss', ...Object.values(BOSS_PICTURES)]

/**
 * Every kind of picture the game asks for, with the paths it asks for. Each row is one check that
 * lists every missing file at once, so a forgotten drawing script run shows up as one clear failure.
 * A new item or spell needs a picture too: add it to its drawing script in scripts/ and run the script.
 */
const PICTURE_GROUPS: [string, string[]][] = [
  // Every tier of every weapon and armor (Copper is the plain id), drawn by scripts/draw-weapon-art.mjs and scripts/draw-armor-art.mjs.
  ['every gear item in every tier', GEAR_IDS.flatMap((base) => tiersOf(base).map((tier) => gearArt(gearInTier(base, tier))))],
  // Amulets are drawn by scripts/draw-amulet-art.mjs: one shop picture per tier.
  ['every amulet tier', AMULET_TIERS.map(amuletArt)],
  // The Bazaar's usable items (the potion) are 16 x 16 letter grids in scripts/gear-art/items.mjs, drawn by scripts/draw-gear-art.mjs.
  ['every usable item', ITEM_IDS.map(itemArt)],
  // Bandit armor is never sold, so its pictures sit in their own folder (drawn by scripts/draw-armor-art.mjs too).
  ['every bandit armor', BANDIT_ARMOR_IDS.map(banditArmorArt)],
  // Troop outfits (the pirate's garb) aren't sold either, so they sit in a folder of their own too.
  ['every troop outfit', TROOP_OUTFIT_IDS.map(troopOutfitArt)],
  // The event pictures are 384 x 216 PNGs in public/art/events/, drawn by scripts/draw-event-art.mjs.
  ['every quest event', eventsFile.events.map((event) => eventArt(event.image))],
  // The gems (onyx and up) are drawn by scripts/draw-money-art.mjs; the four coins are CSS dots, with no picture.
  ['every gem', MONEY_TIERS.filter((tier) => tier.kind === 'gem').map((tier) => gemArt(tier.id))],
  ['every spell', SPELL_IDS.map(spellArt)],
  // A new enemy needs a picture in scripts/draw-enemy-art.mjs, and its weapon one in scripts/draw-weapon-art.mjs.
  ['every enemy and boss', ENEMY_PICTURE_KINDS.map(enemyArt)],
  ['every enemy weapon', ENEMY_PICTURE_KINDS.flatMap((kind) => enemyWeaponArt(kind) ?? [])],
  // The convoy's cart and the gate doors are drawn by scripts/draw-fight-art.mjs.
  ['the convoy cart and the gate doors', (['cart', 'door'] as const).map(structureArt)],
  // Grid tiles: the village wall and gateway, and a ship's deck and mast (boarding battles).
  ['the rampart, gate, deck and mast tiles', ['rampart', 'gate', 'deck', 'mast'].map((tile) => `/art/tiles/${tile}.svg`)],
  // The world map's pictures (castle, villages, convoys, the port town and the shore) are drawn by scripts/draw-map-art.mjs.
  ['every world map picture', Object.values(MAP_ART)],
]

describe('art', () => {
  it.each(PICTURE_GROUPS)('has a picture for %s', (_group, paths) => {
    expect(paths.length).toBeGreaterThan(0)
    expect(missing(paths)).toEqual([])
  })

  // Each tier has a picture of its own (n's tier art plan: only the tips and edges, trim and gems change).
  // Copper keeps the plain file name; the other tiers sit in gear/tiers/, named <id>@<tier>.
  it('keeps the plain file for Copper and puts every other tier in tiers/', () => {
    expect(gearArt('short-sword')).toBe('/art/gear/short-sword.svg')
    expect(gearArt('plate-armor@sapphire')).toBe('/art/gear/tiers/plate-armor@sapphire.svg')
  })

  it('gives the boss its own weapon', () => {
    expect(enemyWeaponArt('boss')).toBe(`/art/${BOSS_WEAPON_ART}.svg`)
  })
})
