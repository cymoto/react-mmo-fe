/**
 * Helpers shared by the fight tests: a game with a convoy held up by an
 * ambush, or a village waiting to be defended. Only test files use this.
 */
import { noTroops, type TroopCounts } from '../../config/troops'
import type { GameState } from '../../core/gameState'
import { frozen, newConvoy } from '../convoys/convoys'
import type { Fight } from '../raids/fights'
import { emptyResources } from '../resources'
import { withFightLetter } from '../../mail/fightLetters'
import { gameWithFirstVillage, testVillage } from './testMap'

/** Two guards and a priest: a small escort. */
export const SMALL_ESCORT: TroopCounts = { ...noTroops(), guard: 2, priest: 1 }

/** A fight for tests, with any changes. */
export const testFight = (changes: Partial<Fight> = {}): Fight => {
  return { id: 'f1', kind: 'ambush', village: 'v1', convoy: 'c1', strength: 2, troops: SMALL_ESCORT, seed: 7, startedAt: 1000, battle: null, ...changes }
}

/**
 * A game at map time 5000 whose first village (Ashford, v1) has a garrison,
 * and whose convoy c1 (100 copper, 10 arrows, with SMALL_ESCORT) was ambushed
 * and frozen at time 1000, with its fight f1 and letter waiting.
 */
export const gameWithAmbush = (): GameState => {
  const village = testVillage({ garrison: 1 }, { garrisonLevel: 1 })
  const game = gameWithFirstVillage(village)
  const load = { ...emptyResources(), copper: 100, arrows: 10 }
  const convoy = frozen(newConvoy('c1', village, load, 0, SMALL_ESCORT), 1000)
  const map = { ...game.map, convoys: [convoy], clock: 5000, nextConvoyNumber: 2 }
  const mail = withFightLetter(game.mail, { fight: 'f1', fightKind: 'ambush', villageName: 'Ashford', sentAt: 1000 })
  return { ...game, map, mail, fights: [testFight()], nextFightNumber: 2 }
}

/**
 * A game at map time 5000 whose first village (Ashford, v1) is under attack:
 * its garrison's troops (SMALL_ESCORT) hold the walls in fight f1, and it has 500 copper stored.
 */
export const gameWithDefense = (): GameState => {
  const village = testVillage({ garrison: 1, copperMine: 1 }, { garrisonLevel: 2, stored: { ...emptyResources(), copper: 500 } })
  const game = gameWithFirstVillage(village)
  const mail = withFightLetter(game.mail, { fight: 'f1', fightKind: 'defense', villageName: 'Ashford', sentAt: 1000 })
  const fight = testFight({ kind: 'defense', convoy: null })
  return { ...game, map: { ...game.map, clock: 5000 }, mail, fights: [fight], nextFightNumber: 2 }
}
