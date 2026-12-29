/**
 * Checks that one battle unit really shows up on the board as a sprite. The test
 * everyUnitHasASprite.test.tsx runs these on every unit of every kind of battle.
 *
 * A unit can go missing from the screen in a few quiet ways, and each check below
 * catches one of them:
 * - it falls back to the old still picture instead of its sprite layers,
 * - a sheet it uses isn't in layout.json (so its rows and size are guessed),
 * - a picture file it points at isn't in public/ (the browser draws nothing),
 * - the animation row it plays isn't in its sheet (a blank frame, or a blank weapon),
 * - its box on the board leaves the sprite no room (what made quest units vanish),
 * - a hero is drawn without their own face and hair (or in a helmet), or a troop with a hero's sheets.
 *
 * Each check returns plain sentences ("skeleton: no file /art/..."), so a failing
 * test lists every problem at once instead of stopping at the first.
 *
 * Only test files use this. It finds the real files in public/ with import.meta.glob,
 * a Vite feature that lists (and here also reads) the files matching a pattern.
 */
import { renderToStaticMarkup } from 'react-dom/server'
import type { Battle } from '../../../../battle/battleState'
import type { BattleMap } from '../../../../battle/grid'
import type { BattleUnit } from '../../../../battle/units'
import { BREATH_ACTION } from '../../../../battle/turns/enemyAction'
import type { EquippedGear } from '../../../../gear/gear'
import type { Adventurer } from '../../../../heroes/adventurers'
import { placeholderSheetUrl } from '../../../../sprites/sheetUrls'
import { rowsOf } from '../../../../sprites/spriteSheets'
import { heroLayers, spriteLayersFor, type SpriteLayer } from '../../../../sprites/unitSprites'
import { baseIdOf, splitTier } from '../../../../gear/gearTiers'
import { DEFAULT_HERO_LOOK } from '../../../../heroes/heroLook'
import { SPRITE_LAYOUT } from '../../../art/sprites'
import { unitBox, unitsOnBoard } from '../../board/unitLook'
import { gearInHand } from '../../controls/gearInHand'
import { actingRow } from '../../fightCard/fightCardLook'
import type { Game } from '../../../useGame'
import { UnitSprite } from '../UnitSprite'

/** The share of its tile a unit's sprite must keep, on each side (0.9 = 90%). */
const LEAST_TILE_SHARE = 0.9

/** The public/ folder, as the glob patterns below see it from this file. */
const PUBLIC = '../../../../../public'

/** A glob's file path ("../../../../../public/art/x.png") as a site path ("/art/x.png"). */
const toSitePath = (path: string): string => {
  return path.replace(PUBLIC, '')
}

/** Every picture in public/art/, as a site path like "/art/sprites/body.png" (files in public/ are served from the site's root). */
const PICTURES: ReadonlySet<string> = new Set(Object.keys(import.meta.glob('../../../../../public/art/**/*.{svg,png}')).map(toSitePath))

/**
 * Every sprite sheet's contents, by site path, as a data URL ("data:image/png;base64,...").
 * `?inline` asks Vite for the file itself rather than its address, so its size can be read.
 */
const SHEET_DATA: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(import.meta.glob<string>('../../../../../public/art/sprites/**/*.png', { query: '?inline', import: 'default', eager: true })).map(
    ([path, data]) => [toSitePath(path), data],
  ),
)

/** True if a site path (like "/art/sprites/body.png") is a real picture in public/. */
export const isPublicFile = (sitePath: string): boolean => {
  return PICTURES.has(sitePath)
}

/** Every problem drawing these units, each on the given battle's board, with the gear the board would pass them. */
export const battleSpriteProblems = (battle: Battle, adventurers: readonly Adventurer[] = []): string[] => {
  return unitsOnBoard(battle).flatMap((unit) => unitSpriteProblems(unit, boardGear(unit, adventurers), battle.map))
}

/**
 * The gear the board passes a unit (the same gearInHand the battle screen uses). It only reads
 * the roster from the game, so a game with just the adventurers is enough here.
 */
export const boardGear = (unit: BattleUnit, adventurers: readonly Adventurer[]): EquippedGear | null => {
  const game = { state: { adventurers } } as unknown as Game
  return gearInHand(game, unit)
}

/** Every problem drawing one unit with this gear on a board shaped like `map`. Empty when it draws fine. */
export const unitSpriteProblems = (unit: BattleUnit, gear: EquippedGear | null, map: Pick<BattleMap, 'cols' | 'rows'>): string[] => {
  const name = `${unit.name} (${unit.kind}, ${unit.id})`
  const html = renderToStaticMarkup(<UnitSprite unit={unit} partyIndex={0} gear={gear} />)
  const problems = [...pictureProblems(unit, html), ...missingFiles(html), ...boxProblems(unit, map)]
  if (!unit.structure) problems.push(...spriteLayers(unit, gear).flatMap((layer) => layerProblems(unit, layer)), ...lookProblems(unit, gear))
  return problems.map((problem) => `${name}: ${problem}`)
}

// ---------------------------------------------------------------------------
// Is it drawn as a sprite at all?
// ---------------------------------------------------------------------------

/** A cart or door must show its picture; everyone else at least one sprite layer (not the old still picture). */
const pictureProblems = (unit: BattleUnit, html: string): string[] => {
  if (unit.structure) return imageSources(html).length > 0 ? [] : ['no picture drawn for the structure']
  return html.includes('sprite-layer') ? [] : ['drawn as a still picture, not from a sprite sheet']
}

/** The layers the board draws for the unit (the same call UnitSprite makes). */
export const spriteLayers = (unit: BattleUnit, gear: EquippedGear | null): SpriteLayer[] => {
  return spriteLayersFor(unit, gear?.armor ?? null)
}

// ---------------------------------------------------------------------------
// Is a hero drawn from their own look, and a troop or bandit from the plain body?
// ---------------------------------------------------------------------------

/**
 * A hero (n: "I wanna see their face + hair at all times") must be drawn from their look's body
 * and hair sheets, and wear armor from hero-armor/ (no helmet or hood), never armor/. A hero from a
 * battle saved before looks uses the default look. A troop or bandit (it has an outfit) must use
 * the plain body.png and armor/, with no hair or hero armor. Monsters with their own sheet are skipped.
 */
const lookProblems = (unit: BattleUnit, gear: EquippedGear | null): string[] => {
  const kinds = spriteLayers(unit, gear).map((layer) => layer.kind)
  if (kinds.includes('enemies')) return []
  return unit.outfit ? outfitLookProblems(unit, gear) : heroLookProblems(unit, gear)
}

/** A hero's layers must be exactly their look's (body, hero armor if worn, hair, weapon). */
const heroLookProblems = (unit: BattleUnit, gear: EquippedGear | null): string[] => {
  const expected = heroLayers(unit.look ?? DEFAULT_HERO_LOOK, gear?.armor, unit.weapon)
  const drawn = spriteLayers(unit, gear)
  return sameLayers(drawn, expected) ? [] : [`a hero drawn from ${layerNames(drawn)}, not their look's ${layerNames(expected)}`]
}

/** A troop or bandit must use body.png and normal armor, with no hero sheets. */
const outfitLookProblems = (unit: BattleUnit, gear: EquippedGear | null): string[] => {
  const drawn = spriteLayers(unit, gear)
  const bodyIsPlain = drawn.some((layer) => layer.kind === 'body' && !layer.id)
  const hasHeroSheet = drawn.some((layer) => layer.kind === 'hair' || layer.kind === 'heroArmor' || (layer.kind === 'body' && layer.id))
  return bodyIsPlain && !hasHeroSheet ? [] : [`a troop or bandit drawn from ${layerNames(drawn)}, not body.png and armor/`]
}

/** True if both lists hold the same layers in the same order. */
const sameLayers = (first: SpriteLayer[], second: SpriteLayer[]): boolean => {
  return layerNames(first) === layerNames(second)
}

/** The layers as one readable line, like "body/male-tan, hair/short-brown". */
const layerNames = (layers: SpriteLayer[]): string => {
  return layers.map((layer) => (layer.id ? `${layer.kind}/${layer.id}` : layer.kind)).join(', ')
}

// ---------------------------------------------------------------------------
// Do the files it points at exist?
// ---------------------------------------------------------------------------

/** Every picture the drawn unit uses (sheet backgrounds and <img> pictures) that isn't a file in public/. */
const missingFiles = (html: string): string[] => {
  return [...backgroundUrls(html), ...imageSources(html)].filter((url) => !isPublicFile(url)).map((url) => `no file public${url}`)
}

/** The sheet URLs in the drawn HTML's styles. React writes the quotes in url('...') as &#x27;. */
const backgroundUrls = (html: string): string[] => {
  return [...html.matchAll(/url\((?:&#x27;|')?([^'&)]+)(?:&#x27;|')?\)/g)].map((match) => match[1])
}

/** The src of every <img> in the drawn HTML. */
const imageSources = (html: string): string[] => {
  return [...html.matchAll(/<img[^>]* src="([^"]+)"/g)].map((match) => match[1])
}

// ---------------------------------------------------------------------------
// Is each layer's sheet listed, and does it have the rows it plays?
// ---------------------------------------------------------------------------

/** Problems with one layer: not listed in layout.json, or missing a row the unit plays (in the list or in the file). */
const layerProblems = (unit: BattleUnit, layer: SpriteLayer): string[] => {
  if (!isListed(layer)) return [`its ${layer.kind} sheet "${layer.id}" is not listed in layout.json`]
  return rowsPlayed(unit).flatMap((row) => rowProblems(layer, row))
}

/**
 * True if layout.json lists this sheet. The troops' body (body.png, no id) always is; a hero's
 * body (with an id) must be under "bodies", hair under "hair" and open-faced armor under "heroArmor".
 * A tiered weapon or hero armor ("dagger@sapphire") must also be drawn in that tier: its plain id
 * under "tieredWeapons" or "tieredHeroArmor", and the tier under "tiers".
 */
const isListed = (layer: SpriteLayer): boolean => {
  if (layer.kind === 'body') return !layer.id || SPRITE_LAYOUT.bodies.includes(layer.id)
  const { base, tier } = splitTier(layer.id!) ?? { base: layer.id!, tier: 'copper' }
  const baseListed = layer.kind === 'weapons' ? SPRITE_LAYOUT.weapons.some((weapon) => weapon.id === base) : (SPRITE_LAYOUT[layer.kind] as string[]).includes(base)
  return baseListed && (tier === 'copper' || isTierListed(layer.kind, base, tier))
}

/** True if layout.json says this item is drawn in this tier above Copper (a sheet in tiers/). */
const isTierListed = (kind: SpriteLayer['kind'], base: string, tier: string): boolean => {
  const items = kind === 'weapons' ? SPRITE_LAYOUT.tieredWeapons : kind === 'heroArmor' ? SPRITE_LAYOUT.tieredHeroArmor : []
  return items.includes(base) && SPRITE_LAYOUT.tiers.includes(tier)
}

/**
 * The animation rows the unit can play: idle always, walk for anyone drawn with hero layers
 * (an enemy's own sheet has no walk, and falls back to idle on purpose), its attack on a fight
 * card, "cast" if it knows a spell or miracle, and the dragon's breath if it breathes fire.
 */
const rowsPlayed = (unit: BattleUnit): string[] => {
  const rows = ['idle', actingRow(unit, 'attacks')]
  if (unit.side === 'party' || unit.outfit) rows.push('walk')
  if (unit.spells.length > 0) rows.push(actingRow(unit, 'casts a spell'))
  if (unit.ability?.kind === 'flameBreath') rows.push(actingRow(unit, BREATH_ACTION))
  return [...new Set(rows)]
}

/**
 * Problems playing one row on a layer: the row must be one of the sheet's rows, a weapon must
 * draw itself in that row (layout.json's "rows"; else it vanishes from the hand), and the PNG
 * must be tall enough to hold it.
 */
const rowProblems = (layer: SpriteLayer, row: string): string[] => {
  const rows = rowsOf(SPRITE_LAYOUT, layer.kind, layer.id)
  const index = rows.indexOf(row)
  if (index < 0) return [`its ${layer.kind} sheet "${layer.id ?? 'body'}" has no "${row}" row`]
  // A tiered weapon ("dagger@sapphire") draws the same rows as its plain one.
  const weapon = layer.kind === 'weapons' ? SPRITE_LAYOUT.weapons.find((each) => each.id === baseIdOf(layer.id!)) : undefined
  if (weapon && !weapon.rows.includes(row)) return [`its weapon "${layer.id}" is not drawn in the "${row}" row`]
  return sheetHeightProblems(layer, index)
}

/** The sheet's PNG must be at least as tall as the row it plays (it would show blank below its end). */
const sheetHeightProblems = (layer: SpriteLayer, rowIndex: number): string[] => {
  const file = sheetFileOf(layer)
  if (!SHEET_DATA[file]) return [] // A missing file is already reported by missingFiles.
  const needed = (rowIndex + 1) * SPRITE_LAYOUT.frame
  const height = pngSize(file).height
  return height >= needed ? [] : [`its sheet ${file} is ${height}px tall, too short for row ${rowIndex + 1}`]
}

/** The placeholder sheet's site path (what's drawn unless a custom sheet is dropped in), like "/art/sprites/hero-armor/plate-armor.png". */
const sheetFileOf = (layer: SpriteLayer): string => {
  return placeholderSheetUrl(layer.kind, layer.id)
}

/**
 * A sprite sheet's width and height. Every PNG starts with an 8-byte signature and then its
 * "IHDR" header, which holds the width at byte 16 and the height at byte 20 (4 bytes each, big end first).
 */
export const pngSize = (sitePath: string): { width: number; height: number } => {
  // atob turns the base64 text after the comma back into the file's bytes (one character per byte).
  const bytes = atob(SHEET_DATA[sitePath].split(',')[1].slice(0, 32))
  return { width: bigEndianAt(bytes, 16), height: bigEndianAt(bytes, 20) }
}

/** The 4-byte whole number starting at `offset`, biggest byte first. */
const bigEndianAt = (bytes: string, offset: number): number => {
  let value = 0
  for (let index = offset; index < offset + 4; index++) value = value * 256 + bytes.charCodeAt(index)
  return value
}

// ---------------------------------------------------------------------------
// Does its box on the board leave the sprite room?
// ---------------------------------------------------------------------------

/**
 * The unit's box on this board must leave the sprite most of its tile. CSS counts a % padding
 * from the board's width, so both the side and the top/bottom padding are compared with a tile's width.
 */
const boxProblems = (unit: BattleUnit, map: Pick<BattleMap, 'cols' | 'rows'>): string[] => {
  const box = unitBox(unit.tile, map.cols, map.rows)
  const tileWidth = 100 / map.cols
  const [vertical, horizontal] = box.padding.split(' ').map((part) => parseFloat(part))
  const shares = [(tileWidth - 2 * horizontal) / tileWidth, (tileWidth - 2 * vertical) / tileWidth]
  const tooSmall = shares.some((share) => share < LEAST_TILE_SHARE)
  return tooSmall ? [`its box on the ${map.cols} x ${map.rows} board leaves the sprite less than 90% of its tile`] : []
}
