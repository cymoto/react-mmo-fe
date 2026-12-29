/**
 * Which garrison fight the Mail tab's battle screen shows, if any: the fight
 * whose battle is on, or else how the last one ended (until the player has
 * seen it). Switching tabs away and back finds it again, since it all comes
 * from the game state.
 */
import type { Battle } from '../../../battle/battleState'
import type { GameState } from '../../../core/gameState'
import { fightInBattle, type Fight, type FightKind, type FightResult } from '../../../map/raids/fights'
import { findVillage } from '../../../map/worldMap'

/** The fight under way (with its village's name), or the result of the one just over. */
export type FightOnScreen = { fight: Fight; villageName: string } | { result: FightResult }

/** The fight to draw, or null when there's no battle on and no result to show. */
export const fightOnScreen = (state: GameState): FightOnScreen | null => {
  const fight = fightInBattle(state.fights)
  if (fight) return { fight, villageName: findVillage(state.map, fight.village)?.name ?? 'the village' }
  // `?? null`: a save made before results were kept has none at all.
  const result = state.fightResult ?? null
  return result ? { result } : null
}

/**
 * What the battle screen needs, the same way whichever of the two it is: a
 * fight still under way keeps these in the fight, a finished one in its result.
 */
export interface ShownFightDetails {
  /** The fight's id, like "f2". */
  fightId: string
  kind: FightKind
  villageName: string
  /** The board to draw: the battle under way, or how it ended. */
  battle: Battle
  /** How it ended, or null while it's still being fought. */
  result: FightResult | null
}

/** Pulls the details out of a fight under way or a finished one, so the screen needn't ask which it has each time. */
export const shownFightDetails = (shown: FightOnScreen): ShownFightDetails => {
  if ('result' in shown) {
    const { result } = shown
    return { fightId: result.fight, kind: result.kind, villageName: result.villageName, battle: result.battle, result }
  }
  const { fight, villageName } = shown
  // fightOnScreen only hands over a fight whose battle has started (fightInBattle), so `battle` is set.
  return { fightId: fight.id, kind: fight.kind, villageName, battle: fight.battle!, result: null }
}
