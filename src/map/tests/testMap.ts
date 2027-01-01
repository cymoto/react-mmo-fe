/**
 * Helpers shared by the map tests: quick ways to make a village with some
 * buildings, and a new game whose first village is a given one.
 */
import { createNewGame, type GameState } from '../../core/gameState'
import { VILLAGE_SPOTS } from '../../config/map'
import { newVillage, type Village } from '../villages'
import { PORT_TOWN_ID } from '../townUnlocks'

/** A village called Ashford ("v1") with these buildings and any other changes. */
export const testVillage = (buildings: Partial<Village['buildings']> = {}, changes: Partial<Village> = {}): Village => {
  const village = newVillage('v1', 'Ashford')
  return { ...village, ...changes, buildings: { ...village.buildings, ...buildings } }
}

/** The same village with these extra buildings (added on top of what it has). */
export const withBuildings = (village: Village, buildings: Partial<Village['buildings']>): Village => {
  return { ...village, buildings: { ...village.buildings, ...buildings } }
}

/** The same village with a garrison at such a high level that it's (all but) never raided, so tests aren't spoiled by a raid. */
export const neverRaided = (village: Village): Village => {
  return { ...withBuildings(village, { garrison: 1 }), garrisonLevel: 200 }
}

/**
 * The game with every town open (every village and the port), as if each town's quest
 * had been won (see map/townUnlocks.ts), for tests about towns rather than about unlocking them.
 */
export const withEveryTownOpen = (state: GameState): GameState => {
  const openTowns = [...state.map.villages.map((village) => village.id), PORT_TOWN_ID]
  // One win per village and one for the port.
  return { ...state, map: { ...state.map, bossWins: VILLAGE_SPOTS.length + 1, openTowns } }
}

/** A new game at time 0 (seed 1, unless given) whose first village is replaced by this one, with every town open. */
export const gameWithFirstVillage = (first: Village, seed = 1): GameState => {
  // No starting money, so a test can count exactly what the map brings in.
  const game = withEveryTownOpen({ ...createNewGame(0, seed), copper: 0n })
  return { ...game, map: { ...game.map, villages: [first, ...game.map.villages.slice(1)] } }
}

/** The first village of a new game at time 0 (seed 1), so it has that game's name and id "v1". */
export const firstVillageOfNewGame = (): Village => {
  return createNewGame(0, 1).map.villages[0]
}

/** Tries seeds 0, 1, 2... until `check` gives back a state, and returns it. Used to find a seed where something rare (like a raid) happens. */
export const seedsUntil = (check: (seed: number) => GameState | null): GameState => {
  for (let seed = 0; seed < 500; seed++) {
    const found = check(seed)
    if (found) return found
  }
  throw new Error('No seed in 500 did it')
}
