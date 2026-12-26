/**
 * The battle screen, for a quest's battle stop, a garrison fight (an
 * ambushed convoy or a village under attack), or a fight on a ship's deck (a
 * boarding in a sea battle): what to do now, the grid
 * (with the picked adventurer's info on its left, a clicked enemy's on its
 * right, the attack forecast over it, and the action popup beside the adventurer
 * who just walked, see ActionPopup.tsx), and End turn.
 *
 * The battle itself lives in the game state (quest.battle, or the fight's battle), so it's saved and the rules
 * change it. What the player is in the middle of doing (who's picked, where the mouse is)
 * is screen state, held by useBattleControls and handed down to every part as `controls`.
 */
import { useState } from 'react'
import type { Battle } from '../../battle/battleState'
import { enemyInfo, structureInfo, troopInfo, unitInfo, type UnitInfo } from '../../battle/descriptions/unitInfo'
import type { BattleUnit } from '../../battle/units'
import type { Adventurer } from '../../heroes/adventurers'
import { findAdventurer } from '../../heroes/adventurers'
import { SUPPLY_KINDS } from '../../map/resources'
import { unitPortraitLayers, type SpriteLayer } from '../../sprites/unitSprites'
import { ResourceAmounts } from '../map/ResourceIcon'
import type { Game } from '../useGame'
import { ownedAction, type BattleOwner } from './battleOwner'
import { BattleBoard, showsPopup } from './board/BattleBoard'
import { enemyTurnOrderText, statusLine } from './battleText'
import { ForecastPopup } from './ForecastPopup'
import { PotionButtons } from './PotionButtons'
import { UnitInfoPopup } from './UnitInfoPopup'
import { useBattleControls, type BattleControls } from './controls/useBattleControls'

/** `owner` says whose battle it is (the quest's or a fight's), so each command goes to the right one. */
export function BattleView({ game, owner, battle }: { game: Game; owner: BattleOwner; battle: Battle }) {
  const controls = useBattleControls(game, owner, battle)
  const fighting = battle.result === 'fighting'

  return (
    // data-testid and data-owner are for the smoke tests (see smoke/README.md): data-owner is "quest", "fight" or "boarding".
    <div className="battle" data-testid="battle" data-owner={owner.kind}>
      <p className="shop-detail battle-status">{statusLine(battle, controls)}</p>
      <div className="battle-field">
        <div className="battle-side battle-side-left">
          <PickedUnitPopup game={game} battle={battle} controls={controls} />
        </div>
        <div className="board-area">
          <BattleBoard battle={battle} controls={controls} />
          {controls.forecast && <ForecastPopup forecast={controls.forecast} battle={battle} controls={controls} />}
        </div>
        <div className="battle-side battle-side-right">
          <InspectedEnemyPopup battle={battle} controls={controls} />
        </div>
      </div>
      {/* A rifleman in a boarding battle can use a potion on the ally next to them, while their action popup is up. */}
      {showsPopup(battle, controls) && (
        <PotionButtons unit={controls.selected!} battle={battle} onUse={(target) => game.send(ownedAction(owner, { type: 'usePotion', unit: controls.selected!.id, target }) as never)} />
      )}
      {/* A fight brings plenty of its own supplies (see battle/fightSetups.ts), so only a quest's are worth showing. */}
      {owner.kind === 'quest' && <SuppliesLine battle={battle} />}
      {fighting && <TurnBar battle={battle} controls={controls} />}
    </div>
  )
}

/**
 * The turn number and the keys, the enemies' turn order, Back (for a touch screen, which has no
 * Escape or right-click) and End turn (greyed out mid-walk, while a parry waits, or while a spell is being cast).
 */
function TurnBar({ battle, controls }: { battle: Battle; controls: BattleControls }) {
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
        disabled={controls.mode.kind === 'walking' || battle.parry !== null || controls.casting !== null || controls.shot !== null || controls.strike !== null}
      >
        End turn
      </button>
    </div>
  )
}

/**
 * The gear and stats popup for the adventurer the player picked. It shows
 * while they choose where to walk and what to do (not while they walk),
 * and stays closed after × until another adventurer is picked.
 */
function PickedUnitPopup({ game, battle, controls }: { game: Game; battle: Battle; controls: BattleControls }) {
  // The id of the adventurer whose popup was closed with ×. Picking someone else shows it again.
  const [closedFor, setClosedFor] = useState<string | null>(null)
  const unit = controls.selected
  const info = unit && pickedInfo(game.state.adventurers, unit)
  const picking = controls.mode.kind !== 'idle' && controls.mode.kind !== 'walking'
  if (!unit || !info || !picking || closedFor === unit.id || battle.result !== 'fighting') return null
  return <UnitInfoPopup info={info} portrait={pickedPortrait(game.state.adventurers, unit)} onClose={() => setClosedFor(unit.id)} />
}

/** The popup's info for a picked unit: an adventurer's (looked up on the roster) or a garrison troop's, or null. */
function pickedInfo(adventurers: Adventurer[], unit: BattleUnit): UnitInfo | null {
  const adventurer = findAdventurer(adventurers, unit.id)
  return adventurer ? unitInfo(adventurer, unit) : troopInfo(unit)
}

/** The picked unit's portrait: a hero's face and hair in the armor they wear (looked up on the roster), or a troop in its outfit. */
function pickedPortrait(adventurers: Adventurer[], unit: BattleUnit): SpriteLayer[] {
  return unitPortraitLayers(unit, findAdventurer(adventurers, unit.id)?.gear.armor ?? null)
}

/** The info for the enemy (or the cart, or a gate door) the player clicked, until × or until it falls. */
function InspectedEnemyPopup({ battle, controls }: { battle: Battle; controls: BattleControls }) {
  const unit = controls.inspected
  if (!unit || battle.result !== 'fighting') return null
  return <UnitInfoPopup info={unit.structure ? structureInfo(unit) : enemyInfo(unit)} enemy onClose={controls.stopInspecting} />
}

/** What's left of the supplies the party brought: bows use arrows, muskets and mortars gunpowder, spells crystals, miracles reverence. */
function SuppliesLine({ battle }: { battle: Battle }) {
  return (
    <p className="shop-detail kingdom-supplies">
      Supplies: <ResourceAmounts kinds={SUPPLY_KINDS} amounts={(kind) => battle.supplies[kind]} />
    </p>
  )
}

