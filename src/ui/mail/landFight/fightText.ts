/**
 * Words for garrison fights (an ambushed convoy, or a village under attack;
 * see src/map/raids/fights.ts) on the Mail, battle and Home screens.
 */
import type { Fight, FightKind, FightResult } from '../../../map/raids/fights'
import { fightInBattle } from '../../../map/raids/fights'
import type { TroopCounts } from '../../../config/troops'
import { hasAnyTroops } from '../../../map/garrison/troopCounts'
import type { NavalFight } from '../../../port/raids/navalFights'
import { troopCountsText } from '../../shared/text/troopWords'
import { countOf } from '../../shared/text/wording'

/** The battle screen's heading: "Ambush on the road from Ashford" or "Defend Ashford". */
export const fightTitle = (kind: FightKind, villageName: string): string => {
  return kind === 'ambush' ? `Ambush on the road from ${villageName}` : `Defend ${villageName}`
}

/** What winning or losing the fight meant, in one line. */
export const fightResultLine = (result: FightResult): string => {
  const place = result.villageName
  if (result.result === 'won') {
    return result.kind === 'ambush' ? `You won! The convoy from ${place} rolls on.` : `You won! The raiders are driven out of ${place}.`
  }
  return result.kind === 'ambush' ? `You lost. Raiders took the convoy from ${place}.` : `You lost. Raiders took everything ${place} had stored.`
}

/** "No troops were lost." or "Lost for good: 1 Guard." */
export const troopsLostLine = (lost: TroopCounts): string => {
  return hasAnyTroops(lost) ? `Lost for good: ${troopCountsText(lost)}.` : 'No troops were lost.'
}

/**
 * Like "1 convoy ambushed and 2 villages under attack. Open your Mail to fight.", or null with no fights waiting.
 * `navalFights` are the port's pirate fights (trade trips stopped at sea, and raids on the port).
 */
export const fightsWaitingLine = (fights: readonly Fight[], navalFights: readonly Pick<NavalFight, 'kind'>[] = []): string | null => {
  const ambushes = fights.filter((fight) => fight.kind === 'ambush').length
  const attacks = fights.length - ambushes
  const seaFights = navalFights.filter((fight) => fight.kind === 'seaFight').length
  const portRaided = navalFights.some((fight) => fight.kind === 'portRaid')
  const parts: string[] = []
  if (ambushes > 0) parts.push(`${countOf(ambushes, 'convoy')} ambushed`)
  if (attacks > 0) parts.push(`${countOf(attacks, 'village')} under attack`)
  if (seaFights > 0) parts.push(`${countOf(seaFights, 'trade trip')} stopped by pirates`)
  if (portRaided) parts.push('the port under attack')
  if (parts.length === 0) return null
  return `${parts.join(' and ')}. Open your Mail to fight.`
}

/**
 * True when this fight's battle can't start yet because another fight's
 * battle is on (only one runs at a time). A fight whose own battle is on
 * is never blocked: its button goes back to it.
 */
export const isWaitingForAnotherBattle = (fight: Fight, fights: readonly Fight[]): boolean => {
  return !fight.battle && fightInBattle(fights) !== undefined
}

/**
 * What a fight letter's button says: "Fight" to start its battle, "Back to
 * the battle" once it's started, or "Another battle is on" while another
 * fight's battle runs (only one runs at a time, so that button is greyed out).
 */
export const fightButtonText = (fight: Fight, fights: readonly Fight[]): string => {
  if (fight.battle) return 'Back to the battle'
  return isWaitingForAnotherBattle(fight, fights) ? 'Another battle is on' : 'Fight'
}
