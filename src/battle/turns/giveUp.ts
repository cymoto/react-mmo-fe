/**
 * Giving up a battle (n: "battles should have a give up button to just lose").
 *
 * Giving up only marks the battle lost. Whoever keeps the battle (a quest, a garrison fight,
 * a naval fight's deck...) then ends it with its usual loss rules, exactly as if the party had
 * been beaten, so giving up costs nothing more than losing would.
 *
 * It can only be done on your own turn: not once the battle is over, and not while the enemy
 * turn is paused on the parry arrow game (battle.parry). What the screen is still playing back
 * (enemy walks, fight cards, the aiming games) is the screen's to hold back, not the rules'.
 */
import { withResult, type Battle } from '../battleState'

/** True when the battle can be given up: it's still on, and the enemy turn isn't paused on the parry game. */
export const canGiveUp = (battle: Battle): boolean => {
  return battle.result === 'fighting' && battle.parry === null
}

/** The battle lost, or the very same battle (nothing happened) when it can't be given up. */
export const giveUpBattle = (battle: Battle): Battle => {
  return canGiveUp(battle) ? { ...battle, result: 'lost' } : battle
}

/**
 * True when the battle was given up: it's lost, but nothing that loses a battle by itself has
 * happened (the party still stands, your own character is up, the carts are whole...).
 * withResult (battleState.ts) is asked what the units alone would say, with the battle put back on.
 * The rules that end a quest use this, so a given-up battle fails the quest like a lost one
 * (until giving up, only a fall could lose a quest's battle), and the words can say "gave up".
 */
export const wasGivenUp = (battle: Battle): boolean => {
  return battle.result === 'lost' && withResult({ ...battle, result: 'fighting' }).result !== 'lost'
}
