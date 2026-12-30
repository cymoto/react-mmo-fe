/**
 * Helpers for the aid quest tests only: a game with an aid quest on the board, the
 * kingdom stocked with food and medicine, and (for a sea route) the port open with ships.
 */
import type { AidRoute } from '../../../config/aidQuests'
import { createNewGame, type GameState } from '../../../core/gameState'
import { SeededDice } from '../../../core/random'
import { withEveryTownOpen } from '../../../map/tests/testMap'
import { portShip } from '../../../port/tests/testPort'
import type { PortShip } from '../../../port/port'
import { mira, rook } from '../../tests/testQuest'
import { rollAidOffer } from '../aidBoard'
import type { QuestOffer } from '../../questBoard'

/** An aid quest on this route needing this much food and medicine, rolled from seed 1 and then set. */
export const aidOffer = (route: AidRoute = 'ground', food = 100, medicine = 60): QuestOffer => {
  const rolled = rollAidOffer(new SeededDice(1), 'aid1', true)
  return { ...rolled, aid: { ...rolled.aid!, route, cargo: { food, medicine } } }
}

/** A crewed transport and a crewed escort, the ships an aid quest's sea route sails with. */
export const AID_SHIPS: PortShip[] = [portShip('s1', 'transport', 3, 6), portShip('s2', 'escort', 6, 4)]

/**
 * A new game (seed 3) with every town open, Mira hired and Rook as your own character, this aid
 * quest as the only quest on the board, the kingdom holding `food` and `medicine`, and these ships in port.
 */
export const aidGame = (offer: QuestOffer = aidOffer(), food = 300, medicine = 300, ships: PortShip[] = AID_SHIPS): GameState => {
  const game = withEveryTownOpen({ ...createNewGame(0, 3), adventurers: [mira, rook], playerHeroId: rook.id })
  return {
    ...game,
    questOffers: [offer],
    map: { ...game.map, supplies: { ...game.map.supplies, food, medicine, arrows: 20 } },
    port: { ...game.port, ships },
  }
}
