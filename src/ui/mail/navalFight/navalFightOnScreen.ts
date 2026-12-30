/**
 * Which naval fight (pirates at sea, or a raid on the port; see src/port/raids/navalFights.ts)
 * the Mail tab's battle screen shows, if any: the one whose battle is on, or else how
 * the last one ended until the player has seen it. Like landFight/fightOnScreen.ts for the garrison's fights.
 */
import type { GameState } from '../../../core/gameState'
import type { NavalBattle } from '../../../naval/navalBattle'
import { navalFightInBattle, type NavalFightKind, type NavalFightResult } from '../../../port/raids/navalFights'

export interface NavalFightOnScreen {
  /** The naval fight's id, like "n2". */
  fightId: string
  kind: NavalFightKind
  /** The sea to draw: the battle under way, or how it ended (null for a raid lost with no one to fight). */
  battle: NavalBattle | null
  /** How it ended, or null while it's still being fought. */
  result: NavalFightResult | null
}

/** The naval fight to draw, or null when no naval battle is on and no result waits. */
export const navalFightOnScreen = (state: GameState): NavalFightOnScreen | null => {
  const fight = navalFightInBattle(state.port.fights)
  if (fight) return { fightId: fight.id, kind: fight.kind, battle: fight.battle, result: null }
  const result = state.port.fightResult
  return result ? { fightId: result.fight, kind: result.kind, battle: result.battle, result } : null
}
