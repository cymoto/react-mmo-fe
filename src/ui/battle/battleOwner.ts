/**
 * Whose battle the battle screen is showing: the quest under way's, a garrison
 * fight's (an ambushed convoy or a village under attack), or the fight on deck in
 * a naval fight's sea battle or an aid quest's sea fight (a ship is being boarded).
 *
 * Every battle action tells the rules which battle it's for (BattleTarget in
 * core/actions.ts): `quest: "q3"` for a quest's, `fight: "f2"` for a fight's,
 * `boarding: "n2"` for the fight on deck in naval fight n2, `aidBoarding: "aid2"` for the
 * fight on deck in aid quest aid2's sea fight.
 * The screen carries a BattleOwner and turns it into that field when it sends.
 */
import { LOCAL_PLAYER, type BattleTarget } from '../../core/actions'

export type BattleOwner = { kind: 'quest'; id: string } | { kind: 'fight'; id: string } | { kind: 'boarding'; id: string } | { kind: 'aidBoarding'; id: string }

/** The field a battle action needs to name this battle: { quest: id }, { fight: id }, { boarding: id } or { aidBoarding: id }. */
export const battleTargetOf = (owner: BattleOwner): BattleTarget => {
  return { [owner.kind]: owner.id }
}

/**
 * A battle command made ready to send to the rules: the battle it's for (from `owner`) and the
 * player sending it (the one at this screen) are added to it.
 */
export const ownedAction = (owner: BattleOwner, command: Record<string, unknown>): Record<string, unknown> => {
  return { ...command, ...battleTargetOf(owner), player: LOCAL_PLAYER }
}
