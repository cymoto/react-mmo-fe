/**
 * The small gold "Scouting" or "Worn out" tag beside a hero's name in the Barracks and the Inn,
 * while they're away with a scouting party or resting after one that failed (styled by
 * .scouting-mark in expeditions.css). Nothing at all for anyone else.
 */
import type { GameState } from '../../core/gameState'
import { scoutingMarkOf } from './scoutingView'

export const ScoutingMark = ({ state, heroId }: { state: GameState; heroId: string }) => {
  const mark = scoutingMarkOf(state, heroId)
  if (!mark) return null
  return (
    <span className="scouting-mark" data-testid="scouting-mark" title="Busy with a scouting party: can't go on quests, expeditions or another party yet">
      {mark}
    </span>
  )
}
