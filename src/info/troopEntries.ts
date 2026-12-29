/**
 * Encyclopedia entries for the garrison troops, and a troop's battle numbers
 * as one line of text (the garrison panel shows that line too).
 */
import { currentMoveRange } from '../battle/statusEffects/haste'
import { troopUnit } from '../battle/garrison/troops'
import type { BattleUnit } from '../battle/units'
import { formatMoney } from '../economy/money'
import { gearInfo } from '../gear/gear'
import { TROOP_PRICES, TROOP_UPKEEP_PER_DAY } from '../config/garrison'
import type { TroopKind } from '../config/troops'
import { TROOP_LOADOUTS, type TroopLoadout } from '../config/troopStats'
import { isTroopOutfit, TROOP_OUTFITS } from '../config/troopOutfits'
import { spellNames, type InfoEntry } from './infoEntry'

/** The id of a troop's entry, like "troop-guard" (a plain "mortarman" is an enemy kind's id too). */
export const troopEntryId = (kind: TroopKind): string => {
  return `troop-${kind}`
}

/** A garrison troop: its gear, miracles, battle numbers at garrison level 1, and what it costs to hire and keep. */
export const troopEntry = (kind: TroopKind): InfoEntry => {
  const loadout = TROOP_LOADOUTS[kind]
  return {
    id: troopEntryId(kind),
    name: loadout.name,
    facts: [
      `Wears ${wornName(loadout.armor)} and carries a ${gearInfo(loadout.weapon).name}`,
      ...(knowsMiracles(kind) ? [`Knows ${spellNames(loadout.spells)}`] : []),
      `At garrison level 1: ${troopNumbersText(kind, 1)}`,
      `Hire for ${formatMoney(TROOP_PRICES[kind])}, then ${formatMoney(TROOP_UPKEEP_PER_DAY)} a day`,
    ],
  }
}

/**
 * A troop's battle numbers at a garrison level, like "HP 30 · Attack 8 ·
 * Defense 4 · Move 4 · Range 3" (with Divinity for a troop that knows
 * miracles, and "5-10" range for a mortar, which can't hit anyone close).
 * It's worked out from the troop's real battle unit (see battle/troops.ts),
 * so it always matches what the troop does in a fight. The garrison panel uses it too.
 */
export const troopNumbersText = (kind: TroopKind, garrisonLevel: number): string => {
  const unit = sampleTroopUnit(kind, garrisonLevel)
  const parts = [`HP ${unit.maxHp}`]
  if (knowsMiracles(kind)) parts.push(`Divinity ${unit.maxDivinity}`)
  parts.push(`Attack ${unit.attack}`, `Defense ${unit.defense}`, `Move ${currentMoveRange(unit)}`, `Range ${attackRangeText(unit)}`)
  return parts.join(' · ')
}

/** The name of what a troop wears: its armor from the armory, or its troop-only outfit (the pirate's garb). */
const wornName = (armor: TroopLoadout['armor']): string => {
  return isTroopOutfit(armor) ? TROOP_OUTFITS[armor].name : gearInfo(armor).name
}

/** True for a troop that knows miracles (only the priest, for now). */
const knowsMiracles = (kind: TroopKind): boolean => {
  return TROOP_LOADOUTS[kind].spells.length > 0
}

/** A troop of this kind built as a battle unit, only to read its numbers (its id and tile don't matter). */
const sampleTroopUnit = (kind: TroopKind, garrisonLevel: number): BattleUnit => {
  return troopUnit(kind, garrisonLevel, `troop-${kind}-1`, { x: 0, y: 0 })
}

/** "3" for a unit that can hit anyone up to 3 away, "2-10" for one (a mortar) that can't hit anyone closer than 2. */
const attackRangeText = (unit: BattleUnit): string => {
  return unit.minAttackRange > 1 ? `${unit.minAttackRange}-${unit.attackRange}` : String(unit.attackRange)
}
