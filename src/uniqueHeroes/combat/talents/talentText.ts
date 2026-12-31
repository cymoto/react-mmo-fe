/**
 * The words for Vairess's Fae talents: the log lines, the fight scene's action, and the lines her
 * (and a dusted enemy's) info popup shows for the effects on them. Plain text, so it can be tested.
 */
import { FAE_TALENTS, FAIRYDUST_MISS_CHANCE, SPARKLESHIELD_DAMAGE_TIMES, type FaeTalentId } from '../../../config/faeTalents'
import type { BattleUnit } from '../../../battle/units'
import { hasFaeTrick, hasSparkleshield, isDusted } from './faeStatuses'

/** The start of a talent's scene action: "uses " + the talent's name, like "uses Fairydust". */
export const TALENT_ACTION_PREFIX = 'uses '

/** The fight scene's action for a talent, like "uses Fairydust" (sceneEffects.ts reads the name back to pick the effect). */
export const talentAction = (talent: FaeTalentId): string => {
  return TALENT_ACTION_PREFIX + FAE_TALENTS[talent].name
}

/** The talent named in a scene action like "uses Blink", or undefined for any other action. */
export const talentOfAction = (action: string): FaeTalentId | undefined => {
  if (!action.startsWith(TALENT_ACTION_PREFIX)) return undefined
  const name = action.slice(TALENT_ACTION_PREFIX.length)
  return (Object.keys(FAE_TALENTS) as FaeTalentId[]).find((talent) => FAE_TALENTS[talent].name === name)
}

/** The log line for using a talent. `caught` is who Fairydust dusted (empty for the others). */
export const talentLogLine = (unit: BattleUnit, talent: FaeTalentId, caught: string[]): string => {
  switch (talent) {
    case 'fairydust':
      return caught.length > 0 ? `${unit.name} scatters Fairydust over ${caught.join(', ')}.` : `${unit.name} scatters Fairydust, but it settles on nobody.`
    case 'sparkleshield':
      return `${unit.name} raises a Sparkleshield.`
    case 'blink':
      return `${unit.name} blinks away.`
    case 'faeTrick':
      return `${unit.name} readies a Fae trick.`
  }
}

/** The log line when a dusted unit's attack (or spell) misses because of the dust. */
export const dustMissLine = (attacker: BattleUnit, target: BattleUnit): string => {
  return `${attacker.name} misses ${target.name} in the Fairydust.`
}

/** One line of a unit's info popup: a label and its value (the same shape unitInfo.ts uses). */
export interface TalentInfoLine {
  label: string
  value: string
}

/** One line for each Fae effect on the unit right now (Fairydust, Sparkleshield, Fae trick), with how many turns it has left. */
export const faeStatusLines = (unit: BattleUnit): TalentInfoLine[] => {
  const lines: TalentInfoLine[] = []
  if (isDusted(unit)) lines.push({ label: 'Fairydust', value: `${percent(FAIRYDUST_MISS_CHANCE)} more misses, ${turnsLeft(unit.dustedTurns!)} left` })
  if (hasSparkleshield(unit)) lines.push({ label: 'Sparkleshield', value: `takes ${percent(SPARKLESHIELD_DAMAGE_TIMES)} damage, ${turnsLeft(unit.sparkleTurns!)} left` })
  if (hasFaeTrick(unit)) lines.push({ label: 'Fae trick', value: `dodges the next lethal hit, ${turnsLeft(unit.faeTrickTurns!)} left` })
  return lines
}

/** 0.5 as "50%". */
const percent = (share: number): string => {
  return `${Math.round(share * 100)}%`
}

/** "1 turn" or "3 turns". */
const turnsLeft = (turns: number): string => {
  return turns === 1 ? '1 turn' : `${turns} turns`
}
