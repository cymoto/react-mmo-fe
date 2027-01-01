/**
 * An aid quest's sea fight (see quests/aid/aidSea.ts): the ships sailing with the cargo
 * against pirates, on the same sea battle view as the Mail's naval fights and the playground
 * (src/ui/naval/NavalBattleView.tsx). The battle lives in the quest (quest.aid.seaBattle), so
 * every order goes to the rules as an aidSeaCommand action and the game saves it. While a ship
 * is boarded, the fight on deck is the grid battle screen, whose commands name the aid quest
 * (aidBoarding). Once the fight is over, `outcome` (what happened and Continue) shows under it.
 */
import type { ReactNode } from 'react'
import { LOCAL_PLAYER } from '../../core/actions'
import { runNavalCommand, type NavalCommand } from '../../naval/commands'
import type { NavalBattle } from '../../naval/navalBattle'
import type { ActiveQuest } from '../../quests/questRun'
import { BattleView } from '../battle/BattleView'
import { AID_SEA_GIVE_UP, DECK_GIVE_UP } from '../battle/giveUpWords'
import { NavalBattleView } from '../naval/NavalBattleView'
import '../naval/naval.css'
import type { Game } from '../useGame'

export const AidSeaStop = ({ quest, game, outcome }: { quest: ActiveQuest; game: Game; outcome: ReactNode }) => {
  const battle = quest.aid!.seaBattle!
  /**
   * Runs one order. The battle view wants the new battle straight away (to play back what
   * happened), but the game's send() hands nothing back, so the order is also worked out here.
   * The rules are pure (same battle + same order = same result), so it's the very battle the game gets.
   */
  const send = (command: NavalCommand): NavalBattle | null => {
    if (battle.result) return null
    game.send({ type: 'aidSeaCommand', quest: quest.id, command, player: LOCAL_PLAYER })
    return runNavalCommand(battle, command)
  }
  return (
    <article className="story-card" data-testid="quest-sea-fight">
      <h3>Pirates! Guard the transports</h3>
      {/* The key keeps this the same view from the last order to the end (so the last shots still play). */}
      <NavalBattleView
        key={`${quest.id}-${quest.stopsDone}`}
        battle={battle}
        send={send}
        giveUpWarning={AID_SEA_GIVE_UP}
        deckView={(deck) => <BattleView key={`${quest.id}-deck`} game={game} owner={{ kind: 'aidBoarding', id: quest.id }} battle={deck} giveUpWarning={DECK_GIVE_UP} />}
      />
      {outcome}
    </article>
  )
}
