/**
 * The popup's line for each spell or miracle a unit has learned: its cost,
 * whether it can be cast now, and a note when it can't (or casts weakly).
 * unitInfo.ts lists one per learned spell.
 */
import { scalesWithPower, SPELLS, type SpellId } from '../magic/spells'
import { focusShare, focusWeaponName, unfocusedPercent } from '../magic/castingFocus'
import type { BattleUnit } from '../units'
import { describeCost } from './spellText'
import type { SpellLine } from './unitInfo'

/**
 * One learned spell. The unit only carries the spells it can cast (see
 * usableSpells in spells.ts), so a learned spell missing from it is one
 * their Agility after armor is too low for.
 */
export const spellLine = (spell: SpellId, unit: BattleUnit): SpellLine => {
  const info = SPELLS[spell]
  const canCast = unit.spells.includes(spell)
  return {
    id: spell,
    name: info.name,
    school: info.school,
    cost: describeCost(spell),
    canCast,
    note: canCast ? weakNote(spell, unit) : `Needs ${info.castAgility} Agility to cast`,
  }
}

/** "25% strength: no Oak staff in hand" when the unit casts this spell weakly (see castingFocus.ts), or "". */
const weakNote = (spell: SpellId, unit: BattleUnit): string => {
  const { school } = SPELLS[spell]
  if (!scalesWithPower(spell) || focusShare(unit, school) === 1) return ''
  return `${unfocusedPercent()} strength: no ${focusWeaponName(school).replace(/^an? /, '')} in hand`
}
