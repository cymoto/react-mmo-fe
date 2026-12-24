/**
 * Which sprite sheets draw a battle unit, and which row (animation) plays.
 *
 * - A hero is three layers stacked in order: the body, then their armor,
 *   then the weapon in their hand. A missing armor or weapon is left out.
 * - An enemy is one whole sheet, named by its kind (like "skeleton_archer").
 * - A garrison troop or a bandit carries its outfit (armor and weapon) on the
 *   unit, and is drawn with the same three layers as a hero. A bandit is always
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
 * battle unit) and the weapons' rows (from layout.json).
 */
import type { BattleUnit } from '../battle/units'
import type { SheetKind } from './spriteSheets'
import { BREATH_ACTION } from '../battle/turns/enemyAction'
import { ENEMIES } from '../config/enemies'

/** One layer to draw: a kind of sheet, and which one (the body needs no id). */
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
  return heroLayers(wornArmor(unit, armor), heldWeapon(unit))
}

/** The hero layers, bottom first: the body, then the armor and the weapon if there are any. */
function heroLayers(armor: string | null | undefined, weapon: string | null | undefined): SpriteLayer[] {
  const layers: SpriteLayer[] = [{ kind: 'body' }]
  if (armor) layers.push({ kind: 'armor', id: armor })
  if (weapon) layers.push({ kind: 'weapons', id: weapon })
  return layers
}

/**
 * The armor drawn on the unit: a bandit's is its outfit's (see banditArmorOf); anyone
 * else wears the hero's own armor if one was passed, else its outfit's (a troop).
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
  return held && weaponRows[held]
}
