/**
 * An aid quest's sea fights: playing one, and how it ended.
 *
 * The orders go through the same rules as any sea battle (naval/commands.ts), and the
 * fight on deck while a ship is boarded through naval/boarding/boardingBattle.ts, with the sea
 * battle's own dice. When the fight is won or lost:
 * - the ships still afloat (and still yours) sail on, with the men left aboard;
 *   ships sunk or taken are gone for good, as in any sea fight (port/raids/navalFightOutcome.ts);
 * - the cargo is shared evenly between the transports, so a transport lost loses its share (n);
 * - a lost fight, or no transport left to carry anything, fails the quest and loses all the cargo.
 */
import type { AidSeaCommandAction } from '../../core/actions'
import type { BattleCommand } from '../../core/battleCommands'
import type { GameState } from '../../core/gameState'
import { withItemsFromUnits } from '../../items/afterBattle'
import { runBoardingCommand } from '../../naval/boarding/boardingBattle'
import { runNavalCommand } from '../../naval/commands'
import type { NavalBattle } from '../../naval/navalBattle'
import { captainUnitsIn } from '../../port/raids/navalFightBattles'
import { shipsLeft } from '../../port/raids/navalFightOutcome'
import type { PortShip } from '../../port/port'
import type { ActiveQuest } from '../activeQuest'
import { cargoShare, noCargo, type AidRun } from './aidQuest'

/** The quest's sea fight, if it's this quest and the fight is still on (no outcome yet). */
const seaFightOn = (state: GameState, questId: string): { quest: ActiveQuest; battle: NavalBattle } | null => {
  const quest = state.activeQuest
  const battle = quest?.aid?.seaBattle
  if (!quest || quest.id !== questId || !battle || battle.result || quest.outcome !== null) return null
  return { quest, battle }
}

/** One of the player's orders in the aid quest's sea fight. Nothing changes if there's no such fight on, or the order changed nothing. */
export const runAidSeaCommand = (state: GameState, action: AidSeaCommandAction): GameState => {
  const on = seaFightOn(state, action.quest)
  if (!on) return state
  return afterSeaCommand(state, on.quest, on.battle, runNavalCommand(on.battle, action.command))
}

/** One grid battle command on the fight on deck while a ship is boarded in the aid quest's sea fight. */
export const runAidBoardingCommand = (state: GameState, questId: string, command: BattleCommand): GameState => {
  const on = seaFightOn(state, questId)
  if (!on) return state
  const battle = runBoardingCommand(on.battle, command)
  if (battle === on.battle) return state
  // A potion a captain used on deck is gone from the hero's own bag at once (see items/afterBattle.ts).
  return afterSeaCommand(withItemsFromUnits(state, captainUnitsIn(battle)), on.quest, on.battle, battle)
}

/** The state after an order: the same if nothing changed, the fight ended if it's won or lost, otherwise the fight goes on. */
const afterSeaCommand = (state: GameState, quest: ActiveQuest, before: NavalBattle, battle: NavalBattle): GameState => {
  if (battle === before) return state
  const aid = { ...quest.aid!, seaBattle: battle }
  if (!battle.result) return { ...state, activeQuest: { ...quest, aid } }
  const ended = afterSeaFight(aid, battle)
  return { ...state, activeQuest: { ...quest, aid: ended.aid, outcome: ended.outcome } }
}

/** How many of these ships are transports (only transports carry the cargo). */
const transportCount = (ships: readonly PortShip[]): number => {
  return ships.filter((ship) => ship.kind === 'transport').length
}

/** The aid run once its sea fight is won or lost (the battle stays, for the screen), and the lines that say how it went. */
export const afterSeaFight = (aid: AidRun, battle: NavalBattle): { aid: AidRun; outcome: string[] } => {
  const ships = shipsLeft(battle, aid.ships)
  const before = transportCount(aid.ships)
  const after = transportCount(ships)
  if (battle.result === 'lost' || after === 0) {
    return { aid: { ...aid, ships, carried: noCargo(), lost: true }, outcome: ['The pirates took the cargo. The aid is lost.'] }
  }
  const carried = cargoShare(aid.carried, before === 0 ? 1 : after / before)
  const lost = before - after
  const lines = ['You beat off the pirates!']
  if (lost > 0) lines.push(`${lost === 1 ? 'A transport was' : `${lost} transports were`} lost with ${lost === 1 ? 'its' : 'their'} cargo. Still aboard: ${carried.food} food and ${carried.medicine} medicine.`)
  return { aid: { ...aid, ships, carried }, outcome: lines }
}
