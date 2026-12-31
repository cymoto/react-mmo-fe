/**
 * Which sprite sheets draw a battle unit (which row, or animation, plays is in attackRows.ts).
 *
 * - A hero (an adventurer from the inn) is drawn from their own look (src/heroes/heroLook.ts),
 *   four layers stacked like paper cut-outs, bottom first: their bald body for their gender and
 *   skin, their armor drawn with no helmet or hood (kind 'heroArmor', so the face always shows),
 *   their hair, then the weapon in their hand. A missing armor or weapon is left out.
 *   A hero from a battle saved before looks existed has none on the unit, and is drawn in
 *   DEFAULT_HERO_LOOK (still with no helmet).
 * - An enemy is one whole sheet, named by its kind (like "skeleton_archer"). So is everyone on a
 *   ship's deck but the heroes: the player's default captain ("navy_captain"), navy riflemen and
 *   sailors, and the pirates' riflemen and deckhands (see hasDeckSheet in battle/boarding/deckCrew.ts),
 *   though they wear outfits or fight for the player. Their sheets sit with the enemies' and, like
 *   theirs, are drawn facing left (the board flips them to face the way they're going).
 * - A garrison troop or a bandit carries its outfit (armor and weapon) on the
 *   unit, and is drawn with three layers: the plain body (body.png), the normal
 *   armor (helmets and hoods and all), then the weapon. A bandit is always
 *   drawn in its kind's bandit armor from src/config/enemies.ts, so a battle saved
 *   back when bandits wore player armor still shows the new bandit look.
 * - A unique hero (like Noelani, see src/config/uniqueHeroes.ts) is one whole sheet of her own,
 *   unique/<id>.png, with her outfit, hair and weapons drawn in. A unit or adventurer is one when it
 *   carries `uniqueHeroId`. Her sheet is cut like a hero's (the six hero rows) and faces right.
 *   In battle (the board and fight cards) she's drawn from her battle sheet instead, if the config
 *   gives her one (`battleSheet`): Noelani rides a brown horse, unique/noelani-mounted.png, a bigger
 *   sheet with rows of its own (see spriteSheets.ts). Her round portrait in the unit info still
 *   comes from her standing sheet, so it shows her face.
 * - On a fight card the one acting plays an attack row: see attackRows.ts.
 *
 * Pure: the caller passes a hero's armor (it lives on the adventurer, not the
 * battle unit). Screens outside battle,
 * which have an adventurer rather than a unit, use adventurerLayers and
 * portraitLayers, so a hero looks the same everywhere.
 */
import type { BattleUnit } from '../battle/units'
import type { SheetKind } from './spriteSheets'
import type { Adventurer } from '../heroes/adventurers'
import { DEFAULT_HERO_LOOK, type HeroLook } from '../heroes/heroLook'
import { hairSheetId, heroBodySheetId } from './heroLookSheets'
import { ENEMIES } from '../config/enemies'
import { baseIdOf } from '../gear/gearTiers'
import { hasDeckSheet } from '../battle/boarding/deckCrew'
import { UNIQUE_HEROES, type UniqueBattleSheet, type UniqueHeroId } from '../config/uniqueHeroes'

/**
 * Anything that may be a unique hero: a battle unit or an adventurer with `uniqueHeroId` set
 * (like 'noelani'). The field is optional, so everyone else (and older saves) just leaves it out.
 */
export interface MaybeUniqueHero {
  uniqueHeroId?: UniqueHeroId | null
}

/**
 * One layer to draw: a kind of sheet, and which one (the body needs no id).
 * A tiered weapon or hero armor keeps its tier in the id, like "plate-armor@sapphire": that tier
 * has a sheet of its own (see sheetFile in src/sprites/sheetUrls.ts), so nothing is tinted.
 */
export interface SpriteLayer {
  kind: SheetKind
  id?: string
}

/** True for a unit drawn from a sheet of its own (a monster or skeleton, or someone on a ship's deck), rather than from hero layers. */
export const hasOwnSheet = (unit: BattleUnit): boolean => {
  return (unit.side === 'enemy' && !unit.outfit) || hasDeckSheet(unit)
}

/**
 * True if the unit's picture faces right: everyone drawn with the hero layers (heroes, troops,
 * bandits). Units with a sheet of their own are drawn facing left (enemies toward the party).
 */
export const isDrawnFacingRight = (unit: BattleUnit): boolean => {
  return !hasOwnSheet(unit)
}

/** The layers that draw this unit, bottom first. `armor` is a hero's armor; a troop or bandit has its own in its outfit. */
export const spriteLayersFor = (unit: BattleUnit & MaybeUniqueHero, armor: string | null): SpriteLayer[] => {
  if (unit.uniqueHeroId) return battleLayersOf(UNIQUE_HEROES[unit.uniqueHeroId]?.battleSheet, unit.uniqueHeroId)
  if (hasOwnSheet(unit)) return [{ kind: 'enemies', id: unit.kind }]
  if (isHero(unit)) return heroLayers(unit.look ?? DEFAULT_HERO_LOOK, armor, heldWeapon(unit))
  return outfitLayers(wornArmor(unit, armor), heldWeapon(unit))
}

/** A unique hero's one layer: her whole sheet, unique/<id>.png (her pistols and outfit are drawn into it). */
export const uniqueHeroLayers = (id: UniqueHeroId): SpriteLayer[] => {
  return [{ kind: 'unique', id }]
}

/** A unique hero's one layer in battle: her battle sheet if she has one (Noelani on her horse), else her standing sheet. */
export const battleLayersOf = (battleSheet: UniqueBattleSheet | undefined, id: UniqueHeroId): SpriteLayer[] => {
  return battleSheet ? [{ kind: 'unique', id: battleSheet.id }] : uniqueHeroLayers(id)
}

/**
 * True for a hero's unit: one with a look, or (from a battle saved before looks) one on the
 * party's side with no outfit. Troops carry an outfit, so they are never heroes here.
 */
const isHero = (unit: BattleUnit): boolean => {
  return Boolean(unit.look) || (unit.side === 'party' && !unit.outfit)
}

/**
 * A hero's layers, bottom first: their body (gender and skin), their armor with no head cover
 * (if they wear any), their hair, and the weapon (if they hold one). Hair goes over the armor so
 * long hair and braids hang down over the back.
 */
export const heroLayers = (look: HeroLook, armor: string | null | undefined, weapon: string | null | undefined): SpriteLayer[] => {
  const layers: SpriteLayer[] = [{ kind: 'body', id: heroBodySheetId(look.gender, look.skin) }]
  if (armor) layers.push(gearLayer('heroArmor', armor))
  layers.push({ kind: 'hair', id: hairSheetId(look.hair, look.hairColor) })
  if (weapon) layers.push(gearLayer('weapons', weapon))
  return layers
}

/**
 * The layer for a piece of gear. A tiered weapon or hero armor ("plate-armor@sapphire") is drawn
 * from that tier's own sheet, where only its metal tips, edges and trim take the tier's color
 * (scripts/draw-sprite-sheets.mjs draws one per tier). Helmeted armor (kind 'armor', worn by
 * troops and bandits) has no tier sheets, so a tiered one there falls back to its plain sheet.
 */
const gearLayer = (kind: SheetKind, item: string): SpriteLayer => {
  return { kind, id: hasTierSheets(kind) ? item : baseIdOf(item) }
}

/** True for the kinds of sheet drawn once per tier: weapons and the heroes' open-faced armor. */
const hasTierSheets = (kind: SheetKind): boolean => {
  return kind === 'weapons' || kind === 'heroArmor'
}

/** An adventurer standing in their gear, for screens outside battle (the same layers as their battle unit). */
export const adventurerLayers = (adventurer: Pick<Adventurer, 'look' | 'gear'> & MaybeUniqueHero): SpriteLayer[] => {
  if (adventurer.uniqueHeroId) return uniqueHeroLayers(adventurer.uniqueHeroId)
  return heroLayers(adventurer.look, adventurer.gear.armor, adventurer.gear.weapon)
}

/** An adventurer's round portrait layers: their body, armor and hair (no weapon), or a unique hero's own sheet. */
export const adventurerPortraitLayers = (adventurer: Pick<Adventurer, 'look' | 'gear'> & MaybeUniqueHero): SpriteLayer[] => {
  if (adventurer.uniqueHeroId) return uniqueHeroLayers(adventurer.uniqueHeroId)
  return portraitLayers(adventurer.look, adventurer.gear.armor)
}

/** A hero's layers for their round portrait: body, armor and hair, with no weapon in the way. */
export const portraitLayers = (look: HeroLook, armor: string | null | undefined): SpriteLayer[] => {
  return heroLayers(look, armor, null)
}

/**
 * The layers for a battle unit's round portrait (the popup when it's picked): the same as on the
 * board, with the weapon left out. A hero shows their face and hair; a troop its helmet or hood;
 * a unique hero her standing sheet.
 */
export const unitPortraitLayers = (unit: BattleUnit & MaybeUniqueHero, armor: string | null): SpriteLayer[] => {
  // A unique hero's portrait is cut from her standing sheet even in battle: her battle sheet (on a horse) is framed differently.
  if (unit.uniqueHeroId) return uniqueHeroLayers(unit.uniqueHeroId)
  return spriteLayersFor(unit, armor).filter((layer) => layer.kind !== 'weapons')
}

/** A troop's or bandit's layers, bottom first: the plain body, then the armor and the weapon if there are any. */
const outfitLayers = (armor: string | null | undefined, weapon: string | null | undefined): SpriteLayer[] => {
  const layers: SpriteLayer[] = [{ kind: 'body' }]
  if (armor) layers.push(gearLayer('armor', armor))
  if (weapon) layers.push(gearLayer('weapons', weapon))
  return layers
}

/**
 * The armor drawn on a troop or bandit: a bandit's is its outfit's (see banditArmorOf); a troop
 * wears the armor passed in if there is one, else its outfit's (the board passes none for troops).
 */
const wornArmor = (unit: BattleUnit, armor: string | null): string | null | undefined => {
  if (unit.side === 'enemy') return banditArmorOf(unit)
  return armor ?? unit.outfit?.armor
}

/**
 * A bandit's armor: the one its kind wears now (src/config/enemies.ts), so a bandit saved in an
 * old battle, when bandits still wore player armor, is drawn in bandit armor too. Falls back to
 * the outfit saved on the unit for a kind with no outfit in the config.
 */
const banditArmorOf = (unit: BattleUnit): string | null | undefined => {
  return ENEMIES[unit.kind]?.outfit?.armor ?? unit.outfit?.armor
}

/** The weapon in the unit's hand: its own, else its outfit's (a troop or bandit). */
export const heldWeapon = (unit: BattleUnit): string | null | undefined => {
  return unit.weapon ?? unit.outfit?.weapon
}
