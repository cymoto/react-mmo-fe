/**
 * Which garrison fight the Mail tab's battle screen shows, if any: the fight
 * whose battle is on, or else how the last one ended (until the player has
 * seen it). Switching tabs away and back finds it again, since it all comes
 * from the game state.
 */
import type { GameState } from '../core/gameState'
import { fightInBattle, type Fight, type FightResult } from '../map/fights'
import { findVillage } from '../map/worldMap'

/** The fight under way (with its village's name), or the result of the one just over. */
export type FightOnScreen = { fight: Fight; villageName: string } | { result: FightResult }

/** The fight to draw, or null when there's no battle on and no result to show. */
export function fightOnScreen(state: GameState): FightOnScreen | null {
  const fight = fightInBattle(state.fights)
  if (fight) return { fight, villageName: findVillage(state.map, fight.village)?.name ?? 'the village' }
  // `?? null`: a save made before results were kept has none at all.
  const result = state.fightResult ?? null
  return result ? { result } : null
}
