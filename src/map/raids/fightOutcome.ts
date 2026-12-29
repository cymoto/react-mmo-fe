/**
 * The end of a fight's battle (an ambushed convoy, or a village under attack):
 * once it's won or lost, finishFight works out what happens.
 *
 * Won: an ambushed convoy carries on (later by the time it stood still),
 *      less what its carts lost: the load is split evenly across the carts,
 *      each hit costs 5% of that cart's share (CART_LOAD_LOSS_PER_HIT), and a
 *      destroyed cart loses its whole share (see cartLoad.ts);
 *      a defended village is fine and sends convoys again. Every troop
 *      comes home alive, even ones that fell.
 * Lost: the convoy's load is lost (the convoy is gone), or the village
 *      loses everything it has stored. Troops that fell are gone for good;
 *      the ones still standing go home.
 * Either way the fight and its letter are gone, with a line of map news,
 * and state.fightResult keeps how it ended for the battle screen.
 */
import { survivingTroops } from '../../battle/garrison/fightSetups'
import { isCart } from '../../battle/board/structures'
import type { BattleUnit } from '../../battle/units'
import { cartsDestroyed, loadAfterCartLosses, totalCartHits } from './cartLoad'
import { noTroops, type TroopCounts } from '../../config/troops'
import type { GameState } from '../../core/gameState'
import { withoutFightLetter } from '../../mail/fightLetters'
import { unfrozen, type Convoy } from '../convoys/convoys'
import { withoutFight, type Fight, type FightResult } from './fights'
import { takeUpTo, troopsMinus } from '../garrison/troopCounts'
import { withNothingStored, type Village } from '../villages'
import { addMapLog, counted, findConvoy, findVillage, replaceConvoy, replaceVillage, withTroopsHome, withoutConvoy, type WorldMap } from '../worldMap'

/** How a fight's battle ended. */
type Outcome = FightResult['result']

/** What happens once a fight's battle is won or lost (see the top of this file). */
export const finishFight = (state: GameState, fight: Fight, result: Outcome): GameState => {
  const village = findVillage(state.map, fight.village)
  const cleared = withFightGone(state, fight)
  if (!village) return cleared
  const comingHome = troopsComingHome(fight, result)
  const map = fight.kind === 'ambush' ? afterAmbush(cleared.map, fight, village, result) : afterDefense(cleared.map, village, result)
  return { ...cleared, map: troopsHome(map, fight, comingHome), fightResult: resultOf(fight, village, result, comingHome) }
}

/** The state without the fight and without its letter in the Mail. */
const withFightGone = (state: GameState, fight: Fight): GameState => {
  return { ...state, fights: withoutFight(state.fights, fight.id), mail: withoutFightLetter(state.mail, fight.id) }
}

/** The troops that come home: all of them after a win (even ones that fell), only the ones still standing after a loss. */
const troopsComingHome = (fight: Fight, result: Outcome): TroopCounts => {
  return result === 'won' ? fight.troops : standingTroops(fight)
}

/** What the battle screen shows once the fight is over: who won, the troops that fell for good, and the final board. */
const resultOf = (fight: Fight, village: Village, result: Outcome, comingHome: TroopCounts): FightResult | null => {
  if (!fight.battle) return null
  return { fight: fight.id, kind: fight.kind, villageName: village.name, result, troopsLost: troopsMinus(fight.troops, comingHome), battle: fight.battle }
}

/** The fight's troops still standing at the end of its battle (never more than went in). */
const standingTroops = (fight: Fight): TroopCounts => {
  if (!fight.battle) return noTroops()
  return takeUpTo(fight.troops, survivingTroops(fight.battle)).taken
}

/**
 * Who comes home where: a won ambush's troops ride on with the convoy (and
 * go home when it arrives); everyone else goes straight home to the village.
 */
const troopsHome = (map: WorldMap, fight: Fight, comingHome: TroopCounts): WorldMap => {
  if (convoyRidesOn(map, fight)) return map
  return withTroopsHome(map, fight.village, comingHome)
}

/** True when the fight was an ambush and its convoy is still on the road (it was won, so the cart moves on). */
const convoyRidesOn = (map: WorldMap, fight: Fight): boolean => {
  return fight.kind === 'ambush' && fight.convoy !== null && findConvoy(map, fight.convoy) !== undefined
}

/** An ambush is over: won, the convoy moves on from the map's time; lost, it's robbed. */
const afterAmbush = (map: WorldMap, fight: Fight, village: Village, result: Outcome): WorldMap => {
  const convoy = fight.convoy === null ? undefined : findConvoy(map, fight.convoy)
  if (result === 'won') {
    const carts = fightCarts(fight)
    const movingAgain = convoy ? replaceConvoy(map, unfrozen(withCartLosses(convoy, carts), map.clock)) : map
    const beaten = addMapLog(movingAgain, `Your troops beat off the ambush on the convoy from ${village.name}.`)
    // reduce adds each line of news to the map in turn, starting from `beaten`.
    return cartLossLines(carts).reduce(addMapLog, beaten)
  }
  const robbed = convoy ? withoutConvoy(map, convoy.id) : map
  return counted(addMapLog(robbed, `Raiders beat your troops and took the convoy from ${village.name}.`), 'convoysRobbed')
}

/** The convoy's carts in the fight's battle (none if it has no battle). */
const fightCarts = (fight: Fight): BattleUnit[] => {
  return fight.battle?.units.filter(isCart) ?? []
}

/** The convoy with its load cut down by what its carts lost (see cartLoad.ts). */
const withCartLosses = (convoy: Convoy, carts: readonly BattleUnit[]): Convoy => {
  return { ...convoy, load: loadAfterCartLosses(convoy.load, carts) }
}

/** The map news about the carts' losses: how often they were hit, and how many were destroyed (nothing if neither). */
const cartLossLines = (carts: readonly BattleUnit[]): string[] => {
  const hits = totalCartHits(carts)
  const destroyed = cartsDestroyed(carts)
  const lines: string[] = []
  if (hits > 0) lines.push(`The carts were hit ${hits} ${hits === 1 ? 'time' : 'times'} and lost some of their load.`)
  if (destroyed > 0) lines.push(destroyed === 1 ? '1 cart was destroyed and its load lost.' : `${destroyed} carts were destroyed and their load lost.`)
  return lines
}

/** A defense is over: won, it counts as a raid beaten off; lost, the village loses its stores. */
const afterDefense = (map: WorldMap, village: Village, result: Outcome): WorldMap => {
  if (result === 'won') return counted(addMapLog(map, `Your troops drove the raiders out of ${village.name}.`), 'raidsBeaten')
  const emptied = replaceVillage(map, withNothingStored(village))
  return counted(addMapLog(emptied, `Raiders beat your troops and took everything ${village.name} had stored.`), 'raidsLost')
}
