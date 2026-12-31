/**
 * The action popup's "Bodyguard ▸" line and its ally picker (see actionPopup.ts), for a unit with
 * Bodyguard (Penelope, see src/uniqueHeroes/combat/bodyguard.ts). The picker has one line per ally
 * standing next to her:
 *
 *   Guard Bran      she guards Bran the moment it's picked
 *   Guard Cara
 *
 * The line is greyed out, saying why, when nobody is next to her, or once she has guarded or attacked
 * this turn (n: guard OR attack; the rule is in src/uniqueHeroes/combat/oneAction.ts). Guarding leaves
 * the popup up: she can still walk what's left of her move.
 */
import type { Battle } from '../../../battle/battleState'
import type { BattleUnit } from '../../../battle/units'
import { bodyguardOf, canBodyguard, guardableAllies, noBodyguardReason } from '../../../uniqueHeroes/combat/bodyguard'
import type { MenuItem } from './actionPopup'

/** The "Bodyguard ▸" line for a unit with Bodyguard (it opens the ally picker), or nothing for anyone else. */
export const bodyguardMenuLines = (battle: Battle, unit: BattleUnit): MenuItem[] => {
  const skill = bodyguardOf(unit)
  if (!skill) return []
  const enabled = canBodyguard(battle, unit)
  return [{ id: 'guard', label: `${skill.name} ▸`, enabled, note: enabled ? undefined : noBodyguardReason(battle, unit), choice: { kind: 'open', submenu: 'guard' } }]
}

/** The ally picker: "Guard Bran" for each ally next to her (none once Bodyguard can't be used). */
export const bodyguardSubItems = (battle: Battle, unit: BattleUnit): MenuItem[] => {
  if (!canBodyguard(battle, unit)) return []
  return guardableAllies(battle, unit).map((ally) => ({ id: `guard:${ally.id}`, label: `Guard ${ally.name}`, enabled: true, choice: { kind: 'guard', ally: ally.id } }))
}
