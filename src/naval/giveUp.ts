/**
 * Giving up a sea battle (n: "battles should have a give up button to just lose").
 *
 * Giving up only marks the battle lost (with a line in the log). Whoever keeps the battle (a
 * naval fight from the Mail, an aid quest's sea fight) then ends it with its usual loss rules,
 * exactly as if the fleet had been beaten: the same losses, nothing extra. Ships still afloat
 * are treated just as those rules treat ships left after a lost fight.
 *
 * It can only be done on your own turn: not once the battle is over, and not while a fight on
 * deck is on (battle.boarding; that fight has its own give up, on the deck's battle screen).
 */
import { withLog, type NavalBattle } from './navalBattle'

/** The line the battle log gets when you give up. */
export const GAVE_UP_LINE = 'You gave up the fight.'

/** True when the sea battle can be given up: it's still on, and no fight on deck is going on. */
export const canGiveUpAtSea = (battle: NavalBattle): boolean => {
  return battle.result === null && !battle.boarding
}

/** The sea battle lost, or the very same battle (nothing happened) when it can't be given up. */
export const giveUpAtSea = (battle: NavalBattle): NavalBattle => {
  return canGiveUpAtSea(battle) ? withLog({ ...battle, result: 'lost' }, GAVE_UP_LINE) : battle
}
