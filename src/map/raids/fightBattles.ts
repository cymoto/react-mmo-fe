/**
 * Fight battles: starting, playing and ending the battle of a fight waiting
 * in the Mail (an ambushed convoy, or a village under attack; see fights.ts).
 *
 * - startFight sets the battle up with the fight's troops (the battle's own
 *   setup is in battle/fightSetups.ts). Only one fight's battle runs at a time.
 * - Battle commands (move, attack, cast, end turn...) that name a fight run
 *   through runFightCommand, with the fight's own seeded dice, the same way a
 *   quest's battle commands do (see quests/battleStop.ts).
 * - When the battle is won or lost, finishFight works out what happens:
 *   Won: an ambushed convoy carries on (later by the time it stood still),
 *        less 5% of its load for every hit its cart took (CART_LOAD_LOSS_PER_HIT);
 *        a defended village is fine and sends convoys again. Every troop
 *        comes home alive, even ones that fell.
 *   Lost: the convoy's load is lost (the convoy is gone), or the village
 *        loses everything it has stored. Troops that fell are gone for good;
 *        the ones still standing go home.
 *   Either way the fight and its letter are gone, with a line of map news,
 *   and state.fightResult keeps how it ended for the battle screen.
 */
import type { Battle } from '../../battle/battleState'
import { CART_ID, createAmbushBattle, createDefenseBattle, survivingTroops, type FightSetup } from '../../battle/garrison/fightSetups'
import { CART_LOAD_LOSS_PER_HIT } from '../../config/fights'
import { noTroops, type TroopCounts } from '../../config/troops'
import type { StartFightAction } from '../../core/actions'
import type { GameState } from '../../core/gameState'
import { SeededDice } from '../../core/random'
import { withoutFightLetter } from '../../mail/fightLetters'
import { unfrozen, type Convoy } from '../convoys/convoys'
import type { Resources } from '../resources'
import { fightInBattle, findFight, replaceFight, withoutFight, type Fight, type FightResult } from './fights'
import { garrisonLevel } from '../garrison/garrison'
import { addTroops, takeUpTo, troopsMinus } from '../garrison/troopCounts'
import { withNothingStored, type Village } from '../villages'
import { addMapLog, counted, findConvoy, findVillage, replaceConvoy, replaceVillage, withTroopsHome, withoutConvoy, type WorldMap } from '../worldMap'

/** How a fight's battle ended. */
type Outcome = FightResult['result']

// --- Starting a battle ---

/**
 * Starts a fight's battle. Refused (the same state back) if the fight isn't
 * there, its battle has already started, or another fight's battle is on.
 */
export function startFight(state: GameState, action: StartFightAction): GameState {
  const fight = findFight(state.fights, action.fight)
  if (!fight || fight.battle !== null || fightInBattle(state.fights)) return state
  const village = findVillage(state.map, fight.village)
  if (!village) return state
  const { fighting, home } = troopsForBattle(fight, village)
  const homeTroopsSet = { ...state, map: replaceVillage(state.map, { ...village, troops: home }) }
  return afterCommand(homeTroopsSet, withBattleStarted(fight, village, fighting))
}

/** The fight with its battle set up, using the fight's own dice (the seed they end on is kept for the battle's next roll). */
function withBattleStarted(fight: Fight, village: Village, fighting: TroopCounts): Fight {
  const dice = new SeededDice(fight.seed)
  const battle = buildBattle(fight.kind, { troops: fighting, garrisonLevel: garrisonLevel(village), strength: fight.strength, dice })
  return { ...fight, troops: fighting, battle, seed: dice.seed }
}

/**
 * Who fights and who stays home. A convoy's escort fights an ambush.
 * In a defense, everyone at home joins the troops already on the walls
 * (so troops hired since the attack help too), and nobody stays home.
 */
function troopsForBattle(fight: Fight, village: Village): { fighting: TroopCounts; home: TroopCounts } {
  if (fight.kind === 'ambush') return { fighting: fight.troops, home: village.troops }
  return { fighting: addTroops(fight.troops, village.troops), home: noTroops() }
}

/** The battle for this kind of fight, from the battle's own setups. */
function buildBattle(kind: Fight['kind'], setup: FightSetup): Battle {
  return kind === 'ambush' ? createAmbushBattle(setup) : createDefenseBattle(setup)
}

// --- Battle commands ---

/**
 * Runs one battle command on a fight's battle. Nothing changes if there's no
 * such fight, its battle hasn't started, or the command changed nothing.
 * Once the battle is won or lost, the fight ends (see finishFight).
 */
export function runFightCommand(
  state: GameState,
  fightId: string,
  command: (battle: Battle, dice: SeededDice) => Battle,
): GameState {
  const fight = findFight(state.fights, fightId)
  if (!fight || !fight.battle || fight.battle.result !== 'fighting') return state
  const dice = new SeededDice(fight.seed)
  const battle = command(fight.battle, dice)
  // A command that changed nothing (like a move out of reach) gives back the very same battle.
  if (battle === fight.battle) return state
  return afterCommand(state, { ...fight, battle, seed: dice.seed })
}

/** The fight with its new battle put back, or, if the battle is over, the fight ended. */
function afterCommand(state: GameState, fight: Fight): GameState {
  const result = fight.battle?.result
  if (result === 'won' || result === 'lost') return finishFight(state, fight, result)
  return { ...state, fights: replaceFight(state.fights, fight) }
}

// --- Ending a fight ---

/** What happens once a fight's battle is won or lost (see the top of this file). */
export function finishFight(state: GameState, fight: Fight, result: Outcome): GameState {
  const village = findVillage(state.map, fight.village)
  const cleared = withFightGone(state, fight)
  if (!village) return cleared
  const comingHome = troopsComingHome(fight, result)
  const map = fight.kind === 'ambush' ? afterAmbush(cleared.map, fight, village, result) : afterDefense(cleared.map, village, result)
  return { ...cleared, map: troopsHome(map, fight, comingHome), fightResult: resultOf(fight, village, result, comingHome) }
}

/** The state without the fight and without its letter in the Mail. */
function withFightGone(state: GameState, fight: Fight): GameState {
  return { ...state, fights: withoutFight(state.fights, fight.id), mail: withoutFightLetter(state.mail, fight.id) }
}

/** The troops that come home: all of them after a win (even ones that fell), only the ones still standing after a loss. */
function troopsComingHome(fight: Fight, result: Outcome): TroopCounts {
  return result === 'won' ? fight.troops : standingTroops(fight)
}

/** What the battle screen shows once the fight is over: who won, the troops that fell for good, and the final board. */
function resultOf(fight: Fight, village: Village, result: Outcome, comingHome: TroopCounts): FightResult | null {
  if (!fight.battle) return null
  return { fight: fight.id, kind: fight.kind, villageName: village.name, result, troopsLost: troopsMinus(fight.troops, comingHome), battle: fight.battle }
}

/** The fight's troops still standing at the end of its battle (never more than went in). */
function standingTroops(fight: Fight): TroopCounts {
  if (!fight.battle) return noTroops()
  return takeUpTo(fight.troops, survivingTroops(fight.battle)).taken
}

/**
 * Who comes home where: a won ambush's troops ride on with the convoy (and
 * go home when it arrives); everyone else goes straight home to the village.
 */
function troopsHome(map: WorldMap, fight: Fight, comingHome: TroopCounts): WorldMap {
  if (convoyRidesOn(map, fight)) return map
  return withTroopsHome(map, fight.village, comingHome)
}

/** True when the fight was an ambush and its convoy is still on the road (it was won, so the cart moves on). */
function convoyRidesOn(map: WorldMap, fight: Fight): boolean {
  return fight.kind === 'ambush' && fight.convoy !== null && findConvoy(map, fight.convoy) !== undefined
}

/** An ambush is over: won, the convoy moves on from the map's time; lost, it's robbed. */
function afterAmbush(map: WorldMap, fight: Fight, village: Village, result: Outcome): WorldMap {
  const convoy = fight.convoy === null ? undefined : findConvoy(map, fight.convoy)
  if (result === 'won') {
    const hits = cartHits(fight)
    const movingAgain = convoy ? replaceConvoy(map, unfrozen(withLoadSpilled(convoy, hits), map.clock)) : map
    const beaten = addMapLog(movingAgain, `Your troops beat off the ambush on the convoy from ${village.name}.`)
    return hits > 0 ? addMapLog(beaten, `The cart was hit ${hits} ${hits === 1 ? 'time' : 'times'} and lost some of its load.`) : beaten
  }
  const robbed = convoy ? withoutConvoy(map, convoy.id) : map
  return counted(addMapLog(robbed, `Raiders beat your troops and took the convoy from ${village.name}.`), 'convoysRobbed')
}

/** How many hits did the cart damage in the fight's battle (0 if it was never hit). */
function cartHits(fight: Fight): number {
  return fight.battle?.units.find((unit) => unit.id === CART_ID)?.hitsTaken ?? 0
}

/**
 * The convoy after its cart was hit `hits` times: each hit spills CART_LOAD_LOSS_PER_HIT of what's
 * left of each resource, so the loads are multiplied by (1 - the loss) once per hit, rounded down.
 */
function withLoadSpilled(convoy: Convoy, hits: number): Convoy {
  if (hits === 0) return convoy
  const kept = (1 - CART_LOAD_LOSS_PER_HIT) ** hits
  const load = Object.fromEntries(Object.entries(convoy.load).map(([kind, amount]) => [kind, Math.floor(amount * kept)])) as Resources
  return { ...convoy, load }
}

/** A defense is over: won, it counts as a raid beaten off; lost, the village loses its stores. */
function afterDefense(map: WorldMap, village: Village, result: Outcome): WorldMap {
  if (result === 'won') return counted(addMapLog(map, `Your troops drove the raiders out of ${village.name}.`), 'raidsBeaten')
  const emptied = replaceVillage(map, withNothingStored(village))
  return counted(addMapLog(emptied, `Raiders beat your troops and took everything ${village.name} had stored.`), 'raidsLost')
}
