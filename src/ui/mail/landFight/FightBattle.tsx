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
import { LOCAL_PLAYER } from '../../../core/actions'
import type { FightResult } from '../../../map/raids/fights'
import { BattleView } from '../../battle/BattleView'
import { fightGiveUpWarning } from '../../battle/giveUpWords'
import { shownFightDetails, type FightOnScreen } from './fightOnScreen'
import { fightResultLine, fightTitle, troopsLostLine } from './fightText'
import type { Game } from '../../useGame'

export const FightBattle = ({ game, shown, onOpenMap }: { game: Game; shown: FightOnScreen; onOpenMap: () => void }) => {
  const { fightId, kind, villageName, battle, result } = shownFightDetails(shown)
  return (
    <article className="story-card">
      <h3>{fightTitle(kind, villageName)}</h3>
      {/* The key keeps this the same BattleView from the last move to the result (so the last attack's card still plays). */}
      <BattleView key={fightId} game={game} owner={{ kind: 'fight', id: fightId }} battle={battle} giveUpWarning={fightGiveUpWarning(kind)} />
      {result && <FightOver game={game} result={result} onOpenMap={onOpenMap} />}
    </article>
  )
}

/** How the fight ended, which troops fell for good, and the way back to the Mail or the Map. */
const FightOver = ({ game, result, onOpenMap }: { game: Game; result: FightResult; onOpenMap: () => void }) => {
  // Dismissing the result is what ends the battle screen: the Mail tab then shows the letters again.
  const dismiss = () => game.send({ type: 'dismissFightResult', player: LOCAL_PLAYER })
  const dismissAndOpenMap = () => {
    dismiss()
    onOpenMap()
  }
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
        <button type="button" className="buy-button" onClick={dismissAndOpenMap}>
          Go to the Map
        </button>
      </div>
    </>
  )
}
