/**
 * Finding a unique hero's abilities from their battle unit.
 *
 * A unique hero's battle unit carries `uniqueHeroId` (like 'noelani', see BattleUnit in
 * src/battle/units.ts). Their config line (src/config/uniqueHeroes.ts) says what they can do:
 * Noelani has twin pistols and Dash; Vairess has fists and Fae talents; Penelope has a spiked club. These lookups give back nothing for an ordinary unit,
 * so the battle rules can ask any unit without checking first.
 *
 * Only the config and types are imported here, so any battle file can use these without a loop of imports.
 */
import { UNIQUE_HEROES, type DashSkill, type FaeFists, type SpikedClub, type TwinPistols, type UniqueHeroConfig } from '../../config/uniqueHeroes'
import type { FaeTalentId } from '../../config/faeTalents'
import type { BattleUnit } from '../../battle/units'

/** The unique hero this unit is (their config line), or undefined for an ordinary unit or an id the config doesn't know. */
export const uniqueHeroOf = (unit: Pick<BattleUnit, 'uniqueHeroId'>): UniqueHeroConfig | undefined => {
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

/** The fists this unit punches with (Vairess's Fae gauntlets), or undefined for anyone without them. */
export const fistsOf = (unit: BattleUnit): FaeFists | undefined => {
  return uniqueHeroOf(unit)?.fists
}

/** True for a unit that fights with fists: its normal attack is a lunge and a punch (see lunge.ts). */
export const hasFists = (unit: BattleUnit): boolean => {
  return fistsOf(unit) !== undefined
}

/** The spiked club this unit smashes with (Penelope's), or undefined for anyone without one. */
export const clubOf = (unit: Pick<BattleUnit, 'uniqueHeroId'>): SpikedClub | undefined => {
  return uniqueHeroOf(unit)?.club
}

/** True for a unit that fights with a spiked club: a heavy smash that heals her (see clubHeal.ts). */
export const hasClub = (unit: Pick<BattleUnit, 'uniqueHeroId'>): boolean => {
  return clubOf(unit) !== undefined
}

/**
 * The Fae talents this unit has (Vairess's), from its own unit (copied there from the config when the
 * unit was made, see src/uniqueHeroes/heroUnit.ts). An empty list for anyone else and in older saves.
 */
export const talentsOf = (unit: BattleUnit): FaeTalentId[] => {
  return unit.talents ?? []
}

/** True for a unit with Fae talents: its menu has "Fae talents" in place of Spell and Miracle. */
export const hasTalents = (unit: BattleUnit): boolean => {
  return talentsOf(unit).length > 0
}
