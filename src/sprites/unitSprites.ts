/**
 * Which sprite sheets draw a battle unit, and which row (animation) plays.
 *
 * - A hero is three layers stacked in order: the body, then their armor,
 *   then the weapon in their hand. A missing armor or weapon is left out.
 * - An enemy is one whole sheet, named by its kind (like "skeleton_archer").
 * - On a fight card the one acting plays an attack row. A hero's normal
 *   attack plays their weapon's own row (a bow plays shoot-bow, a musket,
 *   crossbow or mortar plays shoot-gun, a staff casts, a
 *   sword swings); casting a spell or miracle plays "cast". An enemy plays
 *   its "attack" row whatever it does.
 *
 * Pure: the caller passes the armor (it lives on the adventurer, not the
 * battle unit) and the weapons' rows (from layout.json).
 */
import type { BattleUnit } from '../battle/units'
import type { SheetKind } from './spriteSheets'

/** One layer to draw: a kind of sheet, and which one (the body needs no id). */
export interface SpriteLayer {
  kind: SheetKind
  id?: string
}

/** The layers that draw this unit, bottom first. */
export function spriteLayersFor(unit: BattleUnit, armor: string | null): SpriteLayer[] {
  if (unit.side === 'enemy') return [{ kind: 'enemies', id: unit.kind }]
  const layers: SpriteLayer[] = [{ kind: 'body' }]
  if (armor) layers.push({ kind: 'armor', id: armor })
  if (unit.weapon) layers.push({ kind: 'weapons', id: unit.weapon })
  return layers
}

/** The row a hero plays for a normal attack when their weapon names no row of its own (or they have no weapon). */
const DEFAULT_ATTACK_ROW = 'swing'

/**
 * The row the one acting plays on a fight card, from what it did (the
 * scene's action, like "attacks" or "casts Heal"). `weaponRows` maps a
 * weapon id to its attack row, like { 'hunting-bow': 'shoot-bow' }.
 */
export function attackRowFor(unit: BattleUnit, action: string, weaponRows: Readonly<Record<string, string>>): string {
  if (unit.side === 'enemy') return 'attack'
  if (isCasting(action)) return 'cast'
  return weaponRowOf(unit, weaponRows) || DEFAULT_ATTACK_ROW
}

/** True for a scene action that is a spell or miracle, like "casts Heal". */
function isCasting(action: string): boolean {
  return action.startsWith('casts')
}

/** The attack row of the weapon in the unit's hand, if it has one and the weapon names a row. */
function weaponRowOf(unit: BattleUnit, weaponRows: Readonly<Record<string, string>>): string | null | undefined {
  return unit.weapon && weaponRows[unit.weapon]
}
