/**
 * The action popup's "Fae talents ▸" line and its submenu (see actionPopup.ts), for a unit with Fae
 * talents (Vairess, see src/uniqueHeroes/combat/talents/). One line per talent, in her order:
 *
 *   Fairydust                  aimed: then pick the centre of its 3x3 square (within 4 tiles)
 *   Sparkleshield              used on herself the moment it's picked
 *   Blink (ready in 3 turns)   greyed out while it cools down
 *   Fae trick                  used on herself the moment it's picked
 *
 * Every line is greyed out once she has used a talent or attacked this turn (n: one or the other;
 * the rule is in src/uniqueHeroes/combat/oneAction.ts).
 * A talent used on herself leaves the popup up: she can still walk afterwards.
 */
import { FAE_TALENTS, type FaeTalentId } from '../../../config/faeTalents'
import type { Battle } from '../../../battle/battleState'
import type { BattleUnit } from '../../../battle/units'
import { talentTurnsToWait } from '../../../uniqueHeroes/combat/talents/talentWaits'
import { hasTalents, talentsOf } from '../../../uniqueHeroes/combat/uniqueHeroUnit'
import { hasAttackedThisTurn, hasUsedTalentThisTurn } from '../../../uniqueHeroes/combat/oneAction'
import { canUseTalent, isAimedTalent } from '../../../uniqueHeroes/combat/talents/useFaeTalent'
import { readyText, type MenuItem } from './actionPopup'
import type { TalentMove } from './battleModes'

/** The "Fae talents ▸" line for a unit with talents (it opens their submenu), or nothing for anyone else. */
export const talentMenuLines = (unit: BattleUnit): MenuItem[] => {
  if (!hasTalents(unit)) return []
  return [{ id: 'talent', label: 'Fae talents ▸', enabled: true, choice: { kind: 'open', submenu: 'talent' } }]
}

/** The talents submenu: one line per talent, greyed out (with why) when it can't be used now. */
export const talentSubItems = (battle: Battle, unit: BattleUnit): MenuItem[] => {
  return talentsOf(unit).map((talent) => talentLine(battle, unit, talent))
}

/** One talent's line: its name (and when it's back, while it cools down), and what picking it does. */
const talentLine = (battle: Battle, unit: BattleUnit, talent: FaeTalentId): MenuItem => {
  const wait = talentTurnsToWait(unit, talent)
  const name = FAE_TALENTS[talent].name
  return {
    id: talent,
    label: wait > 0 ? `${name} (${readyText(wait)})` : name,
    enabled: canUseTalent(battle, unit, talent),
    note: whyNot(unit),
    // An aimed talent is a move (then pick its tile); the others are used straight away.
    choice: isAimedTalent(talent) ? { kind: 'move', move: talent as TalentMove } : { kind: 'talent', talent },
  }
}

/** Why every talent is greyed out this turn: one was used already, or she attacked. Undefined otherwise. */
const whyNot = (unit: BattleUnit): string | undefined => {
  if (hasUsedTalentThisTurn(unit)) return 'One talent a turn'
  if (hasAttackedThisTurn(unit)) return 'Already attacked this turn'
  return undefined
}
