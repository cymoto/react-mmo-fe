/**
 * The battle screen, for a quest's battle stop or a garrison fight (an
 * ambushed convoy or a village under attack): what to do now, the grid
 * (with the picked adventurer's info on its left, a clicked enemy's on its
 * right, and the attack forecast over it), the adventurer's menu, the party's HP, MP
 * and Divinity, End turn, and the battle log.
 *
 * The battle itself lives in the game state (quest.battle, or the fight's battle), so it's saved and the rules
 * change it. What the player is in the middle of doing (who's picked, where the mouse is)
 * is screen state, held by useBattleControls and handed down to every part as `controls`.
 */
import { useEffect, useState } from 'react'
import type { Battle } from '../../battle/battleState'
import { enemyInfo, structureInfo, troopInfo, unitInfo, type UnitInfo } from '../../battle/unitInfo'
import type { BattleUnit } from '../../battle/units'
import type { Adventurer } from '../../heroes/adventurers'
import { findAdventurer } from '../../heroes/adventurers'
import { SUPPLY_KINDS } from '../../map/resources'
import { ResourceAmounts } from '../map/ResourceIcon'
import type { Game } from '../useGame'
import { ActionMenu } from './ActionMenu'
import type { BattleOwner } from './battleOwner'
import { BattleBoard } from './BattleBoard'
import { isMenuOpen } from './battleModes'
import { enemyTurnOrderText, poolsText, statusLine } from './battleText'
import { ForecastPopup } from './ForecastPopup'
import { UnitInfoPopup } from './UnitInfoPopup'
import { useBattleControls, type BattleControls } from './useBattleControls'

/** How many log lines to show, newest last. */
const LOG_SHOWN = 6

/** `owner` says whose battle it is (the quest's or a fight's), so each command goes to the right one. */
export function BattleView({ game, owner, battle }: { game: Game; owner: BattleOwner; battle: Battle }) {
  const controls = useBattleControls(game, owner, battle)
  useEscapeGoesBack(controls)
  const fighting = battle.result === 'fighting'
  const showMenu = fighting && controls.selected && isMenuOpen(controls.mode)

  return (
    <div className="battle">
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
      {showMenu && <ActionMenu unit={controls.selected!} battle={battle} controls={controls} />}
      <PartyBars battle={battle} />
      {/* A fight brings plenty of its own supplies (see battle/fightSetups.ts), so only a quest's are worth showing. */}
      {owner.kind === 'quest' && <SuppliesLine battle={battle} />}
      {fighting && <TurnBar battle={battle} controls={controls} />}
      <BattleLog lines={battle.log} />
    </div>
  )
}

/** The turn number, the enemies' turn order, and End turn (greyed out mid-walk, while a parry waits, or while a spell is being cast). */
function TurnBar({ battle, controls }: { battle: Battle; controls: BattleControls }) {
  return (
    <div className="button-row">
      <span className="shop-detail">Turn {battle.turn}. Esc or right-click goes back a step.</span>
      <span className="shop-detail enemy-turn-order">Enemies act in this order: {enemyTurnOrderText(battle)}</span>
      <button type="button" className="buy-button" onClick={controls.endTurn} disabled={controls.mode.kind === 'walking' || battle.parry !== null || controls.casting !== null || controls.shot !== null}>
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
  return <UnitInfoPopup info={info} onClose={() => setClosedFor(unit.id)} />
}

/** The popup's info for a picked unit: an adventurer's (looked up on the roster) or a garrison troop's, or null. */
function pickedInfo(adventurers: Adventurer[], unit: BattleUnit): UnitInfo | null {
  const adventurer = findAdventurer(adventurers, unit.id)
  return adventurer ? unitInfo(adventurer, unit) : troopInfo(unit)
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

/** HP, MP and Divinity for each adventurer, so you can see them without hovering. */
function PartyBars({ battle }: { battle: Battle }) {
  return (
    <ul className="income-list">
      {battle.units
        .filter((unit) => unit.side === 'party')
        .map((unit) => (
          <li key={unit.id} className={unit.hp <= 0 ? 'battle-fallen' : undefined}>
            <span>{unit.name}</span>
            <span>{poolsText(unit)}</span>
          </li>
        ))}
    </ul>
  )
}

/** The newest few lines of what happened. aria-live makes screen readers read new lines out. */
function BattleLog({ lines }: { lines: string[] }) {
  return (
    <div className="story-outcome battle-log" aria-live="polite">
      {lines.slice(-LOG_SHOWN).map((line, index) => (
        <p key={`${lines.length}-${index}`}>{line}</p>
      ))}
    </div>
  )
}

/**
 * Pressing Escape goes back a step, like right-clicking. The listener is on the whole window,
 * since the keyboard isn't tied to any one element. `controls` is new on every draw, so the
 * listener is swapped for a fresh one each time and always calls the newest back().
 */
function useEscapeGoesBack(controls: BattleControls): void {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') controls.backToStart()
    }
    window.addEventListener('keydown', onKey)
    // Remove the listener when the screen goes away (or before adding a fresh one).
    return () => window.removeEventListener('keydown', onKey)
  }, [controls])
}
