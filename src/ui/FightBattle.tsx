/**
 * The battle of a garrison fight (an ambushed convoy, or a village under
 * attack), shown on the Mail tab while it's on (and until the player has
 * seen how it ended). Only troops fight; the controls, quick-time games and
 * End turn are the same as in a quest's battle (see battle/BattleView.tsx).
 *
 * While the battle is on it lives in the fight (state.fights). The moment
 * it's won or lost the fight is gone, and state.fightResult keeps the final
 * board, who won and which troops fell, until Continue is pressed.
 */
import { LOCAL_PLAYER } from '../core/actions'
import type { FightResult } from '../map/fights'
import { BattleView } from './battle/BattleView'
import type { FightOnScreen } from './fightOnScreen'
import { fightResultLine, fightTitle, troopsLostLine } from './fightText'
import type { Game } from './useGame'

export function FightBattle({ game, shown, onOpenMap }: { game: Game; shown: FightOnScreen; onOpenMap: () => void }) {
  const isOver = 'result' in shown
  const kind = isOver ? shown.result.kind : shown.fight.kind
  const villageName = isOver ? shown.result.villageName : shown.villageName
  const fightId = isOver ? shown.result.fight : shown.fight.id
  const battle = isOver ? shown.result.battle : shown.fight.battle!
  return (
    <article className="story-card">
      <h3>{fightTitle(kind, villageName)}</h3>
      {/* The key keeps this the same BattleView from the last move to the result (so the last attack's card still plays). */}
      <BattleView key={fightId} game={game} owner={{ kind: 'fight', id: fightId }} battle={battle} />
      {isOver && <FightOver game={game} result={shown.result} onOpenMap={onOpenMap} />}
    </article>
  )
}

/** How the fight ended, which troops fell for good, and the way back to the Mail or the Map. */
function FightOver({ game, result, onOpenMap }: { game: Game; result: FightResult; onOpenMap: () => void }) {
  const dismiss = () => game.send({ type: 'dismissFightResult', player: LOCAL_PLAYER })
  return (
    <>
      <div className="story-outcome" role="status">
        <p>
          <strong>{fightResultLine(result)}</strong>
        </p>
        <p>{troopsLostLine(result.troopsLost)}</p>
      </div>
      <div className="button-row">
        <button type="button" className="buy-button" onClick={dismiss}>
          Back to Mail
        </button>
        <button
          type="button"
          className="buy-button"
          onClick={() => {
            dismiss()
            onOpenMap()
          }}
        >
          Go to the Map
        </button>
      </div>
    </>
  )
}
