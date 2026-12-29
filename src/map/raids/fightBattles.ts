/**
 * Fight battles: starting, playing and ending the battle of a fight waiting
 * in the Mail (an ambushed convoy, or a village under attack; see fights.ts).
 *
 * - startFight sets the battle up with the fight's troops (the battle's own
 *   setup is in battle/fightSetups.ts). Only one fight's battle runs at a time.
 * - Battle commands (move, attack, cast, end turn...) that name a fight run
 *   through runFightCommand, with the fight's own seeded dice, the same way a
 *   quest's battle commands do (see quests/battleStop.ts).
 * - When the battle is won or lost, finishFight (fightOutcome.ts) works out
 *   what happens to the troops, the convoy or the village.
 */
import type { Battle } from '../../battle/battleState'
import { createAmbushBattle, createDefenseBattle, type FightSetup } from '../../battle/garrison/fightSetups'
import { noTroops, type TroopCounts } from '../../config/troops'
import type { StartFightAction } from '../../core/actions'
import type { GameState } from '../../core/gameState'
import { SeededDice } from '../../core/random'
import { fightInBattle, findFight, replaceFight, type Fight } from './fights'
import { finishFight } from './fightOutcome'
import { garrisonLevel } from '../garrison/garrison'
import { addTroops } from '../garrison/troopCounts'
import type { Village } from '../villages'
import { findVillage, replaceVillage } from '../worldMap'

// --- Starting a battle ---

/**
 * Starts a fight's battle. Refused (the same state back) if the fight isn't
 * there, its battle has already started, or another fight's battle is on.
 */
export const startFight = (state: GameState, action: StartFightAction): GameState => {
  const fight = findFight(state.fights, action.fight)
  if (!fight || fight.battle !== null || fightInBattle(state.fights)) return state
  const village = findVillage(state.map, fight.village)
  if (!village) return state
  const { fighting, home } = troopsForBattle(fight, village)
  const homeTroopsSet = { ...state, map: replaceVillage(state.map, { ...village, troops: home }) }
  return afterCommand(homeTroopsSet, withBattleStarted(fight, village, fighting))
}

/** The fight with its battle set up, using the fight's own dice (the seed they end on is kept for the battle's next roll). */
const withBattleStarted = (fight: Fight, village: Village, fighting: TroopCounts): Fight => {
  const dice = new SeededDice(fight.seed)
  const battle = buildBattle(fight.kind, { troops: fighting, garrisonLevel: garrisonLevel(village), strength: fight.strength, dice })
  return { ...fight, troops: fighting, battle, seed: dice.seed }
}

/**
 * Who fights and who stays home. A convoy's escort fights an ambush.
 * In a defense, everyone at home joins the troops already on the walls
 * (so troops hired since the attack help too), and nobody stays home.
 */
const troopsForBattle = (fight: Fight, village: Village): { fighting: TroopCounts; home: TroopCounts } => {
  if (fight.kind === 'ambush') return { fighting: fight.troops, home: village.troops }
  return { fighting: addTroops(fight.troops, village.troops), home: noTroops() }
}

/** The battle for this kind of fight, from the battle's own setups. */
const buildBattle = (kind: Fight['kind'], setup: FightSetup): Battle => {
  return kind === 'ambush' ? createAmbushBattle(setup) : createDefenseBattle(setup)
}

// --- Battle commands ---

/**
 * Runs one battle command on a fight's battle. Nothing changes if there's no
 * such fight, its battle hasn't started, or the command changed nothing.
 * Once the battle is won or lost, the fight ends (see finishFight in fightOutcome.ts).
 */
export const runFightCommand = (
  state: GameState,
  fightId: string,
  command: (battle: Battle, dice: SeededDice) => Battle,
): GameState => {
  const fight = findFight(state.fights, fightId)
  if (!fight || !fight.battle || fight.battle.result !== 'fighting') return state
  const dice = new SeededDice(fight.seed)
  const battle = command(fight.battle, dice)
  // A command that changed nothing (like a move out of reach) gives back the very same battle.
  if (battle === fight.battle) return state
  return afterCommand(state, { ...fight, battle, seed: dice.seed })
}

/** The fight with its new battle put back, or, if the battle is over, the fight ended. */
const afterCommand = (state: GameState, fight: Fight): GameState => {
  const result = fight.battle?.result
  if (result === 'won' || result === 'lost') return finishFight(state, fight, result)
  return { ...state, fights: replaceFight(state.fights, fight) }
}
