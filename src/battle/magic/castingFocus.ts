/**
 * Casting focus: a hero's spells and miracles are only at full strength with the
 * right weapon in hand.
 *
 * - An oak staff powers spells (Firebolt, Fireball, Lightning Bolt).
 * - A holy mace powers miracles (Heal).
 * Without it, a hero's damage and healing are multiplied by UNFOCUSED_POWER_SHARE
 * (src/config/castingFocus.ts), rounded, and never below 1. Which weapon powers what
 * is each weapon's `focus` in src/config/weapons.ts.
 *
 * A unit's `weakSchools` (set when a hero steps onto the grid, see adventurerUnit.ts)
 * lists the kinds it casts weakly. Enemies and garrison troops don't have it, so
 * they always cast at full strength.
 */
import { UNFOCUSED_POWER_SHARE } from '../../config/castingFocus'
import { WEAPONS } from '../../config/weapons'
import type { BattleUnit } from '../units'
import type { SpellSchool } from './spells'
import { percentText } from '../descriptions/words'

/** Every kind of magic, for working out which ones a weapon doesn't power. */
const SCHOOLS: SpellSchool[] = ['spell', 'miracle']

/** How much of its full strength the unit's spells (or miracles) have: 1, or the unfocused share. */
export const focusShare = (caster: BattleUnit, school: SpellSchool): number => {
  return caster.weakSchools?.includes(school) ? UNFOCUSED_POWER_SHARE : 1
}

/**
 * A spell's hurt or heal amount after the caster's focus: unchanged with the right weapon,
 * otherwise the share of it, rounded, and at least 1 (0 stays 0: there was nothing to heal).
 */
export const focusedAmount = (caster: BattleUnit, school: SpellSchool, amount: number): number => {
  const share = focusShare(caster, school)
  if (share === 1 || amount <= 0) return amount
  return Math.max(1, Math.round(amount * share))
}

/** The kinds of magic a hero casts weakly when their weapon powers `focus` (or nothing, for null). */
export const weakSchoolsFor = (focus: SpellSchool | null): SpellSchool[] => {
  return SCHOOLS.filter((school) => school !== focus)
}

/** The share as a percent for screens, like "25%". */
export const unfocusedPercent = (): string => {
  return percentText(UNFOCUSED_POWER_SHARE)
}

/** The name of the weapon that powers this kind of magic, with "a" or "an": "an Oak staff", "a Holy mace". */
export const focusWeaponName = (school: SpellSchool): string => {
  // Object.values gives every weapon's info; find the one whose focus is this school.
  const weapon = Object.values(WEAPONS).find((info) => 'focus' in info && info.focus === school)
  const name = weapon?.name ?? 'the right weapon'
  return /^[AEIOU]/i.test(name) ? `an ${name}` : `a ${name}`
}
