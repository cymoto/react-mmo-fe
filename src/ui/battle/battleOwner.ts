/**
 * Whose battle the battle screen is showing: the quest under way's, or a
 * garrison fight's (an ambushed convoy or a village under attack).
 *
 * Every battle action tells the rules which battle it's for (BattleTarget in
 * core/actions.ts): `quest: "q3"` for a quest's, `fight: "f2"` for a fight's.
 * The screen carries a BattleOwner and turns it into that field when it sends.
 */
import { LOCAL_PLAYER, type BattleTarget } from '../../core/actions'

export type BattleOwner = { kind: 'quest'; id: string } | { kind: 'fight'; id: string }

/** The field a battle action needs to name this battle: { quest: id } or { fight: id }. */
export function battleTargetOf(owner: BattleOwner): BattleTarget {
  return owner.kind === 'quest' ? { quest: owner.id } : { fight: owner.id }
}

/**
 * A battle command made ready to send to the rules: the battle it's for (from `owner`) and the
 * player sending it (the one at this screen) are added to it.
 */
export function ownedAction(owner: BattleOwner, command: Record<string, unknown>): Record<string, unknown> {
  return { ...command, ...battleTargetOf(owner), player: LOCAL_PLAYER }
}
