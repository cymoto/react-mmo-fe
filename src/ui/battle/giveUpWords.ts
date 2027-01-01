/**
 * What Give up's "are you sure?" card says in each kind of battle (see panels/GiveUpButton.tsx):
 * what losing this battle costs. Giving up is a normal loss (battle/turns/giveUp.ts), so each
 * line just says what that battle's own loss rules do.
 */
import type { Fight } from '../../map/raids/fights'
import type { NavalFightKind } from '../../port/raids/navalFights'
import type { ActiveQuest } from '../../quests/questRun'

/** The battle playground's practice fights: nothing is lost, the fight just ends. */
export const PRACTICE_GIVE_UP = 'End this practice fight?'

/** The fight on a ship's deck while it's boarded: lost just as if your captain fell (the sea battle then goes on). */
export const DECK_GIVE_UP = 'Give up the fight on deck? It’s lost, just as if your captain fell.'

/** An aid quest's sea fight (see quests/aid/aidSea.ts). */
export const AID_SEA_GIVE_UP = 'Give up? The pirates take the cargo, the aid is lost and the quest fails. Ships still afloat go back to port.'

/** A quest's battle: a unique hero's set battle, an expedition's fight, an aid quest's convoy battle, or a quest's last battle. */
export const questGiveUpWarning = (quest: ActiveQuest): string => {
  if (quest.unique) return 'Give up? The quest fails and the unused supplies come back. You can try it again from the Quest board.'
  if (quest.expedition) return 'Give up? The expedition fails: no haul comes home, but the unused supplies do.'
  if (quest.aid) return 'Give up? The raiders take the convoy, the aid is lost and the quest fails.'
  return 'Give up? The quest fails and the unused supplies come back.'
}

/** A garrison fight from the Mail (see map/raids/fightOutcome.ts): an ambushed convoy, or a raid on a village. */
export const fightGiveUpWarning = (kind: Fight['kind']): string => {
  if (kind === 'ambush') return 'Give up? The convoy is lost with everything it carries. Troops still standing go home.'
  return 'Give up? The raiders take everything the village has stored. Troops still standing go home.'
}

/** A naval fight from the Mail (see port/raids/navalFightOutcome.ts): pirates at sea, or a raid on the port. */
export const navalGiveUpWarning = (kind: NavalFightKind): string => {
  if (kind === 'seaFight') return 'Give up? The pirates take the trade trip’s cargo. Ships still afloat come home.'
  return 'Give up? The pirates take the port’s whole stockpile. Ships still afloat come back to port.'
}
