import type { Battle } from '../../../battle/battleState'
import { enemyTurnOrderText } from '../battleText'
import type { BattleControls } from '../controls/useBattleControls'

/**
 * The turn number and the keys, the enemies' turn order, Back (for a touch screen, which has no
 * Escape or right-click) and End turn (greyed out mid-walk, while a parry waits, while a spell is
 * being cast, or while the enemy turn is still playing back: `playingBack`, see usePlayback.ts).
 */
export const TurnBar = ({ battle, controls, playingBack }: { battle: Battle; controls: BattleControls; playingBack: boolean }) => {
  return (
    <div className="button-row">
      <span className="shop-detail" data-testid="battle-turn" data-turn={battle.turn}>
        Turn {battle.turn}. Arrows or WASD move, Enter picks, Tab switches adventurer, Esc or right-click goes back a step.
      </span>
      <span className="shop-detail enemy-turn-order">Enemies act in this order: {enemyTurnOrderText(battle)}</span>
      <button type="button" className="small-button" onClick={controls.back} disabled={controls.mode.kind === 'idle' || controls.mode.kind === 'walking'}>
        Back
      </button>
      <button
        type="button"
        className="buy-button"
        data-testid="end-turn"
        onClick={controls.endTurn}
        disabled={playingBack || controls.mode.kind === 'walking' || battle.parry !== null || controls.casting !== null || controls.shot !== null || controls.strike !== null}
      >
        End turn
      </button>
    </div>
  )
}
