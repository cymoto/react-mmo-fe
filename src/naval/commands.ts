/**
 * The orders the screen can give, and the one function that runs them.
 *
 * Every order goes through runNavalCommand, which rolls the battle's own seeded
 * dice (and saves the moved-on seed back), clears the last order's events, and
 * refuses orders for ships that aren't the player's. An order that can't be
 * carried out hands back the very same battle, so the screen can tell nothing happened.
 * While a fight on deck is going on (battle.boarding), no order goes at sea: the deck
 * fight's own commands are run by runBoardingCommand (boarding/boardingBattle.ts).
 */
import type { Tile } from '../battle/grid'
import { SeededDice } from '../core/random'
import { boardShip } from './boarding/boarding'
import { fireBroadside } from './cannons'
import { moveShip } from './movement'
import { findShip, type NavalBattle } from './navalBattle'
import { fireRifles } from './rifles'
import type { Broadside } from './ships'
import { endPlayerTurn, finishShip } from './turns'
import { giveUpAtSea } from './giveUp'
import { undoSail, withoutSailRecords, withSailRecorded } from './undoSail'

export type NavalCommand =
  | { kind: 'move'; shipId: string; path: Tile[] }
  | { kind: 'broadside'; shipId: string; side: Broadside; targetId: string }
  | { kind: 'rifles'; shipId: string; targetId: string }
  | { kind: 'board'; shipId: string; targetId: string }
  /** Takes the ship's sail back, to where it was before (Escape; see undoSail.ts). */
  | { kind: 'undoSail'; shipId: string }
  /** The player is done with this ship for the turn, even if it has moves or guns left. */
  | { kind: 'finishShip'; shipId: string }
  | { kind: 'endTurn' }
  /** Give up: the battle is lost, just as if the fleet had been beaten (see giveUp.ts). */
  | { kind: 'giveUp' }

/**
 * Carries out one of the player's commands, with the battle's own seeded dice.
 * A command for a ship that isn't the player's, or one that changes nothing,
 * gives back the very same battle.
 */
export const runNavalCommand = (battle: NavalBattle, command: NavalCommand): NavalBattle => {
  if (battle.boarding || ('shipId' in command && findShip(battle, command.shipId)?.side !== 'player')) return battle
  const dice = new SeededDice(battle.seed)
  const fresh = { ...withRecordsCleared(battle, command), events: [] }
  const next = carryOut(fresh, command, dice)
  return next === fresh ? battle : { ...next, seed: dice.seed }
}

/**
 * Every order but taking a sail back clears the ships' "where it sailed from" records
 * (see undoSail.ts), so a sail can only be taken back until something else happens.
 * A ship sailing again keeps its own record, so its legs go back together.
 */
const withRecordsCleared = (battle: NavalBattle, command: NavalCommand): NavalBattle => {
  if (command.kind === 'undoSail') return battle
  return withoutSailRecords(battle, command.kind === 'move' ? command.shipId : undefined)
}

/** Sends each kind of command to the rule for it. */
const carryOut = (battle: NavalBattle, command: NavalCommand, dice: SeededDice): NavalBattle => {
  switch (command.kind) {
    case 'move':
      // The path is the gold arrow: the ship's tile first, then each tile it sails through.
      // It remembers where it was, so the sail can be taken back.
      return withSailRecorded(battle, moveShip(battle, command.shipId, command.path), command.shipId)
    case 'undoSail':
      return undoSail(battle, command.shipId)
    case 'broadside':
      return fireBroadside(battle, command.shipId, command.side, command.targetId, dice)
    case 'rifles':
      return fireRifles(battle, command.shipId, command.targetId, dice)
    case 'board':
      return boardShip(battle, command.shipId, command.targetId)
    case 'finishShip':
      return finishShip(battle, command.shipId)
    case 'endTurn':
      return endPlayerTurn(battle, dice)
    case 'giveUp':
      return giveUpAtSea(battle)
  }
}
