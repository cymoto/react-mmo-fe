/**
 * The sea battle of a naval fight (pirates at sea, or a raid on the port), shown
 * on the Mail tab while it's on and until the player has seen how it ended.
 * It reuses the naval playground's battle view (src/ui/naval/NavalBattleView.tsx),
 * but the battle lives in the game state (state.port.fights), so every order goes
 * to the rules as a navalFightCommand action and the game saves it. While a ship is
 * boarded, the fight on deck is the grid battle screen, whose commands name the boarding.
 *
 * The moment the battle is won or lost the fight is gone, and port.fightResult keeps
 * the final sea, who won, the ships and wall cannons lost and what the pirates took,
 * until Done is pressed.
 */
import { LOCAL_PLAYER } from '../../../core/actions'
import { isEmpty } from '../../../map/resources'
import { runNavalCommand, type NavalCommand } from '../../../naval/commands'
import type { NavalBattle } from '../../../naval/navalBattle'
import type { NavalFightResult } from '../../../port/raids/navalFights'
import { CarriedAmounts } from '../../map/HeldAmounts'
import { BattleView } from '../../battle/BattleView'
import { DECK_GIVE_UP, navalGiveUpWarning } from '../../battle/giveUpWords'
import { NavalBattleView } from '../../naval/NavalBattleView'
import '../../naval/naval.css'
import type { Game } from '../../useGame'
import type { NavalFightOnScreen } from './navalFightOnScreen'
import { navalFightTitle, navalResultLines } from './navalFightText'

export const NavalFightBattle = ({ game, shown, onOpenMap }: { game: Game; shown: NavalFightOnScreen; onOpenMap: () => void }) => {
  const { fightId, kind, battle, result } = shown
  /**
   * Runs one order. The battle view wants the new battle straight away (to play back what
   * happened), but the game's send() hands nothing back, so the order is also worked out here.
   * The rules are pure (same battle + same order = same result), so it's the very battle the game gets.
   */
  const send = (command: NavalCommand): NavalBattle | null => {
    if (!battle || result) return null
    game.send({ type: 'navalFightCommand', fight: fightId, command, player: LOCAL_PLAYER })
    return runNavalCommand(battle, command)
  }
  return (
    <article className="story-card">
      <h3>{navalFightTitle(kind)}</h3>
      {/* The key keeps this the same view from the last order to the result (so the last shots still play). */}
      {battle && (
        <NavalBattleView
          key={fightId}
          battle={battle}
          send={send}
          giveUpWarning={navalGiveUpWarning(kind)}
          // The fight on deck's commands go to the rules named by the boarding (the naval fight's id), so the game saves them.
          deckView={(deck) => <BattleView key={`${fightId}-deck`} game={game} owner={{ kind: 'boarding', id: fightId }} battle={deck} giveUpWarning={DECK_GIVE_UP} />}
        />
      )}
      {result && <NavalFightOver game={game} result={result} onOpenMap={onOpenMap} />}
    </article>
  )
}

/** How the fight ended, what was lost, and Done (back to the Mail) or the way to the Map's port. */
const NavalFightOver = ({ game, result, onOpenMap }: { game: Game; result: NavalFightResult; onOpenMap: () => void }) => {
  // Dismissing the result is what ends the battle screen: the Mail tab then shows the letters again.
  const dismiss = () => game.send({ type: 'dismissNavalFightResult', player: LOCAL_PLAYER })
  const dismissAndOpenMap = () => {
    dismiss()
    onOpenMap()
  }
  const [outcome, ...losses] = navalResultLines(result)
  return (
    <>
      <div className="story-outcome" role="status">
        <p>
          <strong>{outcome}</strong>
        </p>
        {losses.map((line) => (
          <p key={line}>{line}</p>
        ))}
        {!isEmpty(result.resourcesLost) && (
          <p>
            Pirates took: <CarriedAmounts load={result.resourcesLost} />
          </p>
        )}
      </div>
      <div className="button-row">
        <button type="button" className="buy-button" onClick={dismiss}>
          Done
        </button>
        <button type="button" className="buy-button" onClick={dismissAndOpenMap}>
          Go to the Map
        </button>
      </div>
    </>
  )
}
