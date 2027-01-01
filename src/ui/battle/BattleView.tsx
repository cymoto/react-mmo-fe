/**
 * The battle screen, for a quest's battle stop, a garrison fight (an
 * ambushed convoy or a village under attack), or a fight on a ship's deck (a
 * boarding in a sea battle): what to do now, the grid
 * (with the picked adventurer's info on its left, a clicked enemy's on its
 * right, the attack forecast over it, and the action popup beside the adventurer
 * who just walked, see ActionPopup.tsx), and End turn (with Give up beside it, see panels/GiveUpButton.tsx). The popups and bars
 * around the board are in panels/.
 *
 * The battle itself lives in the game state (quest.battle, or the fight's battle), so it's saved and the rules
 * change it. What the player is in the middle of doing (who's picked, where the mouse is)
 * is screen state, held by useBattleControls and handed down to every part as `controls`.
 * The enemy turn's playback (usePlayback) runs here too, so the board can draw it and the
 * turn bar can grey out End turn until it's over.
 */
import type { Battle } from '../../battle/battleState'
import { SUPPLY_KINDS } from '../../map/resources'
import { ResourceAmounts } from '../map/ResourceIcon'
import type { Game } from '../useGame'
import type { BattleOwner } from './battleOwner'
import { BattleBoard } from './board/BattleBoard'
import { statusLine } from './battleText'
import { ForecastPopup } from './panels/ForecastPopup'
import { InspectedEnemyPopup, PickedUnitPopup } from './panels/SidePanels'
import { TurnBar } from './panels/TurnBar'
import { useBattleControls } from './controls/useBattleControls'
import { usePlayback } from './board/usePlayback'

/**
 * `owner` says whose battle it is (the quest's or a fight's), so each command goes to the right one.
 * `giveUpWarning` is what Give up's "are you sure?" card says losing this battle costs (see giveUpWords.ts).
 */
export const BattleView = ({ game, owner, battle, giveUpWarning }: { game: Game; owner: BattleOwner; battle: Battle; giveUpWarning: string }) => {
  const controls = useBattleControls(game, owner, battle)
  // The enemy walks and fight scene cards still to play, for the board and End turn.
  const playback = usePlayback(battle)
  const fighting = battle.result === 'fighting'

  return (
    // data-testid and data-owner are for the smoke tests (see smoke/README.md): data-owner is "quest", "fight", "boarding" or "aidBoarding".
    <div className="battle" data-testid="battle" data-owner={owner.kind}>
      <p className="shop-detail battle-status">{statusLine(battle, controls)}</p>
      <div className="battle-field">
        <div className="battle-side battle-side-left">
          <PickedUnitPopup game={game} battle={battle} controls={controls} />
        </div>
        <div className="board-area">
          <BattleBoard battle={battle} controls={controls} playback={playback} />
          {controls.forecast && <ForecastPopup forecast={controls.forecast} battle={battle} controls={controls} />}
        </div>
        <div className="battle-side battle-side-right">
          <InspectedEnemyPopup battle={battle} controls={controls} />
        </div>
      </div>
      {/* A fight brings plenty of its own supplies (see battle/fightSetups.ts), so only a quest's are worth showing. */}
      {owner.kind === 'quest' && <SuppliesLine battle={battle} />}
      {fighting && <TurnBar battle={battle} controls={controls} playingBack={playback.playing} giveUpWarning={giveUpWarning} />}
    </div>
  )
}

/** What's left of the supplies the party brought: bows use arrows, muskets and mortars gunpowder, spells crystals, miracles reverence. */
const SuppliesLine = ({ battle }: { battle: Battle }) => {
  return (
    <p className="shop-detail kingdom-supplies">
      Supplies: <ResourceAmounts kinds={SUPPLY_KINDS} amounts={(kind) => battle.supplies[kind]} />
    </p>
  )
}

