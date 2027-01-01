/**
 * The small gold tag beside a hero's name in the Barracks and the Inn, with a live countdown:
 * "Scouting, back in 12:34" while they're away with a scouting party, "Worn out, ready in 8:02"
 * while they rest after one that failed (styled by .scouting-mark in expeditions.css). It redraws
 * with every tick of the game's clock, so the countdown goes down each second. Nothing for anyone else.
 * The party pickers show the same words as the reason a hero can't be picked (see quests/usePartyPicks.ts).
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
