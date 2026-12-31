/**
 * Which row (animation) of its sprite sheets a unit plays when it acts on a fight card.
 *
 * On a fight card the one acting plays an attack row. A hero's normal
 * attack plays their weapon's own row (a bow plays shoot-bow, a musket,
 * crossbow or mortar plays shoot-gun, a staff casts, a
 * sword swings); casting a spell or miracle plays "cast". An enemy plays
 * its "attack" row whatever it does, unless that move has a row of its own
 * (the dragon's flame breath plays "breathe", see ENEMY_MOVE_ROWS). A unique hero's normal
 * attack plays her battle sheet's attack row from the config (Noelani on her horse: "shoot", the
 * horse rears and she fires; Penelope: "smash", her huge club's windup smash), or, with no battle sheet, her standing sheet's twin-pistol row
 * ("shoot-gun", see UNIQUE_ATTACK_ROW).
 *
 * Pure: the caller passes the weapons' rows (from layout.json).
 */
import type { BattleUnit } from '../battle/units'
import { BREATH_ACTION } from '../battle/turns/enemyAction'
import { baseIdOf } from '../gear/gearTiers'
import { hasOwnSheet, heldWeapon, type MaybeUniqueHero } from './unitSprites'
import { UNIQUE_HEROES, type UniqueBattleSheet } from '../config/uniqueHeroes'

/** Enemy moves with a row of their own on the enemy's sheet, by the scene's action words. Everything else plays "attack". */
const ENEMY_MOVE_ROWS: Readonly<Record<string, string>> = {
  [BREATH_ACTION]: 'breathe',
}

/** The row a hero plays for a normal attack when their weapon names no row of its own (or they have no weapon). */
const DEFAULT_ATTACK_ROW = 'swing'

/** The row a unique hero with no battle sheet plays for a normal attack: her sheet's shoot-gun row (twin pistols, both arms out). */
const UNIQUE_ATTACK_ROW = 'shoot-gun'

/**
 * The row the one acting plays on a fight card, from what it did (the
 * scene's action, like "attacks" or "casts Heal"). `weaponRows` maps a
 * weapon id to its attack row, like { 'hunting-bow': 'shoot-bow' }.
 */
export const attackRowFor = (unit: BattleUnit & MaybeUniqueHero, action: string, weaponRows: Readonly<Record<string, string>>): string => {
  if (hasOwnSheet(unit)) return ENEMY_MOVE_ROWS[action] ?? 'attack'
  if (isCasting(action)) return 'cast'
  if (unit.uniqueHeroId) return uniqueAttackRowOf(UNIQUE_HEROES[unit.uniqueHeroId]?.battleSheet)
  return weaponRowOf(unit, weaponRows) || DEFAULT_ATTACK_ROW
}

/** A unique hero's attack row: her battle sheet's own (like "shoot"), or the standing sheet's twin-pistol row. */
export const uniqueAttackRowOf = (battleSheet: UniqueBattleSheet | undefined): string => {
  return battleSheet?.attackRow ?? UNIQUE_ATTACK_ROW
}

/** True for a scene action that is a spell or miracle, like "casts Heal". */
const isCasting = (action: string): boolean => {
  return action.startsWith('casts')
}

/** The attack row of the weapon in the unit's hand (or its outfit's, for a bandit), if it has one and the weapon names a row. */
const weaponRowOf = (unit: BattleUnit, weaponRows: Readonly<Record<string, string>>): string | null | undefined => {
  const held = heldWeapon(unit)
  // A tiered weapon ("hunting-bow@gold") plays the same row as its plain one.
  return held && weaponRows[baseIdOf(held)]
}

/** Penelope's Bodyguard pose (club planted behind her, front arm out): a row of her battle sheet. */
export const GUARD_ROW = 'bodyguard'

/**
 * The row a unit plays standing on the board: "walk" while it walks, the Bodyguard pose while it
 * guards an ally (only Penelope ever does; her pose's last frames hold still, so it loops), else "idle".
 */
export const standingRowFor = (unit: Pick<BattleUnit, 'guarding'>, walking: boolean): string => {
  if (walking) return 'walk'
  return unit.guarding ? GUARD_ROW : 'idle'
}
