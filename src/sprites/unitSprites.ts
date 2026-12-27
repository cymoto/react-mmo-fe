/**
 * Which sprite sheets draw a battle unit, and which row (animation) plays.
 *
 * - A hero (an adventurer from the inn) is drawn from their own look (src/heroes/heroLook.ts),
 *   four layers stacked like paper cut-outs, bottom first: their bald body for their gender and
 *   skin, their armor drawn with no helmet or hood (kind 'heroArmor', so the face always shows),
 *   their hair, then the weapon in their hand. A missing armor or weapon is left out.
 *   A hero from a battle saved before looks existed has none on the unit, and is drawn in
 *   DEFAULT_HERO_LOOK (still with no helmet).
 * - An enemy is one whole sheet, named by its kind (like "skeleton_archer").
 * - A garrison troop or a bandit carries its outfit (armor and weapon) on the
 *   unit, and is drawn with three layers: the plain body (body.png), the normal
 *   armor (helmets and hoods and all), then the weapon. A bandit is always
 *   drawn in its kind's bandit armor from src/config/enemies.ts, so a battle saved
 *   back when bandits wore player armor still shows the new bandit look.
 * - On a fight card the one acting plays an attack row. A hero's normal
 *   attack plays their weapon's own row (a bow plays shoot-bow, a musket,
 *   crossbow or mortar plays shoot-gun, a staff casts, a
 *   sword swings); casting a spell or miracle plays "cast". An enemy plays
 *   its "attack" row whatever it does, unless that move has a row of its own
 *   (the dragon's flame breath plays "breathe", see ENEMY_MOVE_ROWS).
 *
 * Pure: the caller passes a hero's armor (it lives on the adventurer, not the
 * battle unit) and the weapons' rows (from layout.json). Screens outside battle,
 * which have an adventurer rather than a unit, use adventurerLayers and
 * portraitLayers, so a hero looks the same everywhere.
 */
import type { BattleUnit } from '../battle/units'
import type { SheetKind } from './spriteSheets'
import type { Adventurer } from '../heroes/adventurers'
import { DEFAULT_HERO_LOOK, type HeroLook } from '../heroes/heroLook'
import { hairSheetId, heroBodySheetId } from './heroLookSheets'
import { BREATH_ACTION } from '../battle/turns/enemyAction'
import { ENEMIES } from '../config/enemies'
import { baseIdOf } from '../gear/gearTiers'

/**
 * One layer to draw: a kind of sheet, and which one (the body needs no id).
 * A tiered weapon or hero armor keeps its tier in the id, like "plate-armor@sapphire": that tier
 * has a sheet of its own (see sheetFile in src/sprites/spriteSheets.ts), so nothing is tinted.
 */
export interface SpriteLayer {
  kind: SheetKind
  id?: string
}

/** True for an enemy drawn from a sheet of its own (a monster or skeleton), rather than from hero layers. */
function hasOwnSheet(unit: BattleUnit): boolean {
  return unit.side === 'enemy' && !unit.outfit
}

/**
 * True if the unit's picture faces right: everyone drawn with the hero layers (heroes, troops,
 * bandits). Enemies with a sheet of their own are drawn facing left, toward the party.
 */
export function isDrawnFacingRight(unit: BattleUnit): boolean {
  return !hasOwnSheet(unit)
}

/** The layers that draw this unit, bottom first. `armor` is a hero's armor; a troop or bandit has its own in its outfit. */
export function spriteLayersFor(unit: BattleUnit, armor: string | null): SpriteLayer[] {
  if (hasOwnSheet(unit)) return [{ kind: 'enemies', id: unit.kind }]
  if (isHero(unit)) return heroLayers(unit.look ?? DEFAULT_HERO_LOOK, armor, heldWeapon(unit))
  return outfitLayers(wornArmor(unit, armor), heldWeapon(unit))
}

/**
 * True for a hero's unit: one with a look, or (from a battle saved before looks) one on the
 * party's side with no outfit. Troops carry an outfit, so they are never heroes here.
 */
function isHero(unit: BattleUnit): boolean {
  return Boolean(unit.look) || (unit.side === 'party' && !unit.outfit)
}

/**
 * A hero's layers, bottom first: their body (gender and skin), their armor with no head cover
 * (if they wear any), their hair, and the weapon (if they hold one). Hair goes over the armor so
 * long hair and braids hang down over the back.
 */
export function heroLayers(look: HeroLook, armor: string | null | undefined, weapon: string | null | undefined): SpriteLayer[] {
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
function gearLayer(kind: SheetKind, item: string): SpriteLayer {
  return { kind, id: hasTierSheets(kind) ? item : baseIdOf(item) }
}

/** True for the kinds of sheet drawn once per tier: weapons and the heroes' open-faced armor. */
function hasTierSheets(kind: SheetKind): boolean {
  return kind === 'weapons' || kind === 'heroArmor'
}

/** An adventurer standing in their gear, for screens outside battle (the same layers as their battle unit). */
export function adventurerLayers(adventurer: Pick<Adventurer, 'look' | 'gear'>): SpriteLayer[] {
  return heroLayers(adventurer.look, adventurer.gear.armor, adventurer.gear.weapon)
}

/** A hero's layers for their round portrait: body, armor and hair, with no weapon in the way. */
export function portraitLayers(look: HeroLook, armor: string | null | undefined): SpriteLayer[] {
  return heroLayers(look, armor, null)
}

/**
 * The layers for a battle unit's round portrait (the popup when it's picked): the same as on the
 * board, with the weapon left out. A hero shows their face and hair; a troop its helmet or hood.
 */
export function unitPortraitLayers(unit: BattleUnit, armor: string | null): SpriteLayer[] {
  return spriteLayersFor(unit, armor).filter((layer) => layer.kind !== 'weapons')
}

/** A troop's or bandit's layers, bottom first: the plain body, then the armor and the weapon if there are any. */
function outfitLayers(armor: string | null | undefined, weapon: string | null | undefined): SpriteLayer[] {
  const layers: SpriteLayer[] = [{ kind: 'body' }]
  if (armor) layers.push(gearLayer('armor', armor))
  if (weapon) layers.push(gearLayer('weapons', weapon))
  return layers
}

/**
 * The armor drawn on a troop or bandit: a bandit's is its outfit's (see banditArmorOf); a troop
 * wears the armor passed in if there is one, else its outfit's (the board passes none for troops).
 */
function wornArmor(unit: BattleUnit, armor: string | null): string | null | undefined {
  if (unit.side === 'enemy') return banditArmorOf(unit)
  return armor ?? unit.outfit?.armor
}

/**
 * A bandit's armor: the one its kind wears now (src/config/enemies.ts), so a bandit saved in an
 * old battle, when bandits still wore player armor, is drawn in bandit armor too. Falls back to
 * the outfit saved on the unit for a kind with no outfit in the config.
 */
function banditArmorOf(unit: BattleUnit): string | null | undefined {
  return ENEMIES[unit.kind]?.outfit?.armor ?? unit.outfit?.armor
}

/** The weapon in the unit's hand: its own, else its outfit's (a troop or bandit). */
function heldWeapon(unit: BattleUnit): string | null | undefined {
  return unit.weapon ?? unit.outfit?.weapon
}

/** Enemy moves with a row of their own on the enemy's sheet, by the scene's action words. Everything else plays "attack". */
const ENEMY_MOVE_ROWS: Readonly<Record<string, string>> = {
  [BREATH_ACTION]: 'breathe',
}

/** The row a hero plays for a normal attack when their weapon names no row of its own (or they have no weapon). */
const DEFAULT_ATTACK_ROW = 'swing'

/**
 * The row the one acting plays on a fight card, from what it did (the
 * scene's action, like "attacks" or "casts Heal"). `weaponRows` maps a
 * weapon id to its attack row, like { 'hunting-bow': 'shoot-bow' }.
 */
export function attackRowFor(unit: BattleUnit, action: string, weaponRows: Readonly<Record<string, string>>): string {
  if (hasOwnSheet(unit)) return ENEMY_MOVE_ROWS[action] ?? 'attack'
  if (isCasting(action)) return 'cast'
  return weaponRowOf(unit, weaponRows) || DEFAULT_ATTACK_ROW
}

/** True for a scene action that is a spell or miracle, like "casts Heal". */
function isCasting(action: string): boolean {
  return action.startsWith('casts')
}

/** The attack row of the weapon in the unit's hand (or its outfit's, for a bandit), if it has one and the weapon names a row. */
function weaponRowOf(unit: BattleUnit, weaponRows: Readonly<Record<string, string>>): string | null | undefined {
  const held = heldWeapon(unit)
  // A tiered weapon ("hunting-bow@gold") plays the same row as its plain one.
  return held && weaponRows[baseIdOf(held)]
}
