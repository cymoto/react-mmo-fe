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
 *   Won: an ambushed convoy carries on (later by the time it stood still);
 *        a defended village is fine and sends convoys again. Every troop
 *        comes home alive, even ones that fell.
 *   Lost: the convoy's load is lost (the convoy is gone), or the village
 *        loses everything it has stored. Troops that fell are gone for good;
 *        the ones still standing go home.
 *   Either way the fight and its letter are gone, with a line of map news,
 *   and state.fightResult keeps how it ended for the battle screen.
 */
import type { Battle } from '../battle/battleState'
import { createAmbushBattle, createDefenseBattle, survivingTroops, type FightSetup } from '../battle/fightSetups'
import type { TroopCounts } from '../config/troops'
import { noTroops } from '../config/troops'
import type { StartFightAction } from '../core/actions'
import type { GameState } from '../core/gameState'
import { SeededDice } from '../core/random'
import { withoutFightLetter } from '../mail/fightLetters'
import { unfrozen } from './convoys'
import { fightInBattle, findFight, replaceFight, withoutFight, type Fight, type FightResult } from './fights'
import { garrisonLevel } from './garrison'
import { emptyResources } from './resources'
import { addTroops, takeUpTo, troopsMinus } from './troopCounts'
import type { Village } from './villages'
import { addMapLog, counted, findVillage, replaceVillage, type WorldMap } from './worldMap'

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
  const dice = new SeededDice(fight.seed)
  const battle = buildBattle(fight.kind, { troops: fighting, garrisonLevel: garrisonLevel(village), strength: fight.strength, dice })
  const startedFight: Fight = { ...fight, troops: fighting, battle, seed: dice.seed }
  const withHome = { ...state, map: replaceVillage(state.map, { ...village, troops: home }) }
  return afterCommand(withHome, startedFight)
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
export function finishFight(state: GameState, fight: Fight, result: 'won' | 'lost'): GameState {
  const village = findVillage(state.map, fight.village)
  const cleared = { ...state, fights: withoutFight(state.fights, fight.id), mail: withoutFightLetter(state.mail, fight.id) }
  if (!village) return cleared
  const comingHome = result === 'won' ? fight.troops : standingTroops(fight)
  const map = fight.kind === 'ambush' ? afterAmbush(cleared.map, fight, village, result) : afterDefense(cleared.map, village, result)
  return { ...cleared, map: troopsHome(map, fight, comingHome), fightResult: resultOf(fight, village, result, comingHome) }
}

/** What the battle screen shows once the fight is over: who won, the troops that fell for good, and the final board. */
function resultOf(fight: Fight, village: Village, result: 'won' | 'lost', comingHome: TroopCounts): FightResult | null {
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
  const convoyRidesOn = fight.kind === 'ambush' && map.convoys.some((convoy) => convoy.id === fight.convoy)
  if (convoyRidesOn) return map
  const village = findVillage(map, fight.village)!
  return replaceVillage(map, { ...village, troops: addTroops(village.troops, comingHome) })
}

/** An ambush is over: won, the convoy moves on from the map's time; lost, it's robbed. */
function afterAmbush(map: WorldMap, fight: Fight, village: Village, result: 'won' | 'lost'): WorldMap {
  if (result === 'won') {
    const convoys = map.convoys.map((convoy) => (convoy.id === fight.convoy ? unfrozen(convoy, map.clock) : convoy))
    return addMapLog({ ...map, convoys }, `Your troops beat off the ambush on the convoy from ${village.name}.`)
  }
  const convoys = map.convoys.filter((convoy) => convoy.id !== fight.convoy)
  return counted(addMapLog({ ...map, convoys }, `Raiders beat your troops and took the convoy from ${village.name}.`), 'convoysRobbed')
}

/** A defense is over: won, it counts as a raid beaten off; lost, the village loses its stores. */
function afterDefense(map: WorldMap, village: Village, result: 'won' | 'lost'): WorldMap {
  if (result === 'won') return counted(addMapLog(map, `Your troops drove the raiders out of ${village.name}.`), 'raidsBeaten')
  const emptied = replaceVillage(map, { ...village, stored: emptyResources() })
  return counted(addMapLog(emptied, `Raiders beat your troops and took everything ${village.name} had stored.`), 'raidsLost')
}
