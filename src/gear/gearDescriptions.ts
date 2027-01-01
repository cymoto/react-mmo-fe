/**
 * Gear descriptions: the short line that says on screen what an item does,
 * like "+3 attack, +1 armor, can parry". The armory, the Info tab and the
 * battle popup all show it.
 *
 * The line is built from three parts, always in this order:
 * 1. the bonuses ("+3 attack"),
 * 2. the stats it raises ("+2 Faith"),
 * 3. its special rules ("range 4", "can parry", "hard to hit with", "uses 1 arrow per attack").
 */
import { percentText } from '../core/percentText'
import { STAT_INFO, type StatName } from '../heroes/stats'
import { STRIKE_DIFFICULTIES } from '../config/strikeGame'
import { UNFOCUSED_POWER_SHARE } from '../config/castingFocus'
import type { SpellSchool } from '../battle/magic/spells'
import { armorAgilityCost, gearInfo } from './gearCatalog'
import type { AmmoKind, AmmoUse, BonusKind, GearId, GearInfo } from './gear'

/** A short line like "+3 attack, +1 armor, can parry" for showing what an item does. */
export const describeBonus = (id: GearId): string => {
  const info = gearInfo(id)
  return [...bonusParts(info), ...statBonusParts(info), ...ruleParts(info)].join(', ')
}

/** How each kind of bonus is named on screen. */
const BONUS_LABELS: Record<BonusKind, string> = {
  attack: 'attack',
  spellPower: 'spell power',
  miraclePower: 'miracle power',
  armor: 'armor',
}

/** "+3 attack", "+1 armor" and so on. */
const bonusParts = (info: GearInfo): string[] => {
  const bonuses = Object.entries(info.bonus) as [BonusKind, number][]
  return bonuses.map(([kind, amount]) => `+${amount} ${BONUS_LABELS[kind]}`)
}

/** "+2 Faith" and so on, for robes and suits. */
const statBonusParts = (info: GearInfo): string[] => {
  const raised = Object.entries(info.statBonus ?? {}) as [StatName, number][]
  return raised.map(([stat, amount]) => `+${amount} ${STAT_INFO[stat].label}`)
}

/** The special rules, in a few words each, in a fixed order. */
const ruleParts = (info: GearInfo): string[] => {
  const parts: string[] = []
  if (info.weight) parts.push(describeWeight(info.weight))
  const otherStat = attackStatIfNotStrength(info)
  if (otherStat) parts.push(`hits with ${STAT_INFO[otherStat].label}`)
  if (info.range && info.range > 1) parts.push(describeRange(info.range, info.minRange))
  if (info.arcs) parts.push('fires over mountains')
  const strikeLabel = STRIKE_DIFFICULTIES[info.strikeDifficulty ?? 'normal'].label
  if (strikeLabel) parts.push(strikeLabel)
  if (info.parries && !info.cantParry) parts.push('can parry')
  if (info.cantParry) parts.push("can't parry")
  if (info.counters) parts.push('counter attacks')
  if (info.cantMoveAndShoot) parts.push("can't move and shoot")
  if (info.bracedAim) parts.push('steadier aim standing still')
  if (info.noDodge) parts.push('no dodging while held')
  if (info.ammo) parts.push(describeAmmo(info.ammo))
  if (info.focus) parts.push(describeFocus(info.focus))
  return parts
}

/** "powers up spells (25% as strong without it)": the holder's spells or miracles are only at full strength with it. */
const describeFocus = (focus: SpellSchool): string => {
  return `powers up ${focus}s (${percentText(UNFOCUSED_POWER_SHARE)} as strong without it)`
}

/** "heavy armor, -5 Agility" and so on. */
const describeWeight = (weight: NonNullable<GearInfo['weight']>): string => {
  return `${weight} armor, -${armorAgilityCost(weight)} Agility`
}

/** The stat a weapon hits with when it isn't Strength (a dagger's Agility, a mortar's Wisdom), or null. */
const attackStatIfNotStrength = (info: GearInfo): StatName | null => {
  return info.attackStat && info.attackStat !== 'strength' ? info.attackStat : null
}

/** "range 4", or "range 5 to 10" for a weapon that can't hit close up. */
const describeRange = (range: number, minRange: number | undefined): string => {
  return minRange ? `range ${minRange} to ${range}` : `range ${range}`
}

/** "uses 1 arrow per attack", "uses 5 gunpowder per attack" and so on. */
const describeAmmo = (ammo: AmmoUse): string => {
  return `uses ${ammo.perAttack} ${ammoWord(ammo.kind, ammo.perAttack)} per attack`
}

/** The word for the ammo: "arrow" or "arrows" by how many; gunpowder is the same either way. */
const ammoWord = (kind: AmmoKind, count: number): string => {
  if (kind === 'arrows') return count === 1 ? 'arrow' : 'arrows'
  return 'gunpowder'
}
