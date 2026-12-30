/**
 * Finding a unique hero's abilities from their battle unit.
 *
 * A unique hero's battle unit carries `uniqueHeroId` (like 'noelani', see BattleUnit in
 * src/battle/units.ts). Their config line (src/config/uniqueHeroes.ts) says what they can do:
 * Noelani has twin pistols and Dash. These lookups give back nothing for an ordinary unit,
 * so the battle rules can ask any unit without checking first.
 *
 * Only the config and types are imported here, so any battle file can use these without a loop of imports.
 */
import { UNIQUE_HEROES, type DashSkill, type TwinPistols, type UniqueHeroConfig } from '../../config/uniqueHeroes'
import type { BattleUnit } from '../../battle/units'

/** The unique hero this unit is (their config line), or undefined for an ordinary unit or an id the config doesn't know. */
export const uniqueHeroOf = (unit: BattleUnit): UniqueHeroConfig | undefined => {
  return unit.uniqueHeroId ? UNIQUE_HEROES[unit.uniqueHeroId] : undefined
}

/** The twin pistols this unit fights with (Noelani's), or undefined for anyone without them. */
export const twinPistolsOf = (unit: BattleUnit): TwinPistols | undefined => {
  return uniqueHeroOf(unit)?.pistols
}

/** True for a unit that fights with twin pistols. */
export const hasTwinPistols = (unit: BattleUnit): boolean => {
  return twinPistolsOf(unit) !== undefined
}

/** The Dash skill this unit has (Noelani's), or undefined for anyone without it. */
export const dashOf = (unit: BattleUnit): DashSkill | undefined => {
  return uniqueHeroOf(unit)?.dash
}
