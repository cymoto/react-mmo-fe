/**
 * The battle screen at a quest's battle stop: what to do now, the grid
 * (with the picked adventurer's info on its left, a clicked enemy's on its
 * right, and the attack forecast over it), the adventurer's menu, the party's HP, MP
 * and Divinity, End turn, and the battle log.
 */
import { useEffect, useState } from 'react'
import { findAdventurer } from '../../heroes/adventurers'
import { findUnit, type Battle } from '../../battle/battleState'
import { enemyTurnOrder } from '../../battle/enemyPhase'
import { currentMoveRange } from '../../battle/haste'
import { isAimed, SPELLS } from '../../battle/spells'
import { enemyInfo, unitInfo } from '../../battle/unitInfo'
import type { ActiveQuest } from '../../quests/questRun'
import type { Game } from '../useGame'
import { ActionMenu } from './ActionMenu'
import { BattleBoard } from './BattleBoard'
import { ForecastPopup } from './ForecastPopup'
import { UnitInfoPopup } from './UnitInfoPopup'
import { useBattleControls, type BattleControls } from './useBattleControls'
import { SUPPLY_KINDS } from '../../map/resources'
import { ResourceAmount } from '../map/ResourceIcon'

/** How many log lines to show, newest last. */
const LOG_SHOWN = 6

export function BattleView({ game, quest, battle }: { game: Game; quest: ActiveQuest; battle: Battle }) {
  const controls = useBattleControls(game, quest, battle)
  useEscapeGoesBack(controls)
  const fighting = battle.result === 'fighting'
  const showMenu = fighting && controls.selected && (controls.mode.kind === 'acting' || controls.mode.kind === 'targeting')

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
      <SuppliesLine battle={battle} />
      {fighting && (
        <div className="button-row">
          <span className="shop-detail">Turn {battle.turn}. Esc or right-click goes back a step.</span>
          <EnemyTurnOrder battle={battle} />
          <button type="button" className="buy-button" onClick={controls.endTurn} disabled={controls.mode.kind === 'walking' || battle.parry !== null}>
            End turn
          </button>
        </div>
      )}
      <BattleLog lines={battle.log} />
    </div>
  )
}

/** "Enemies act in this order: Skeleton, Skeleton archer, The Bone Abbot", matching the numbers on the board. */
function EnemyTurnOrder({ battle }: { battle: Battle }) {
  const names = enemyTurnOrder(battle).map((id, index) => `${index + 1}. ${findUnit(battle, id)!.name}`)
  return <span className="shop-detail enemy-turn-order">Enemies act in this order: {names.join(', ')}</span>
}

/** One line telling the player what they can do right now. */
function statusLine(battle: Battle, controls: BattleControls): string {
  if (battle.result === 'won') return 'Victory!'
  if (battle.result === 'lost') return 'Defeat.'
  if (battle.parry) return 'Parry! Press the arrows in order (arrow keys or WASD) before the bar runs out.'
  const { mode, selected } = controls
  if (mode.kind === 'moving' && selected) {
    return `${selected.name}: ${controls.arrow.length - 1} of ${currentMoveRange(selected)} moves. Click a blue tile to walk there.`
  }
  if (mode.kind === 'walking') return `${selected?.name ?? 'The adventurer'} is on the way.`
  if (mode.kind === 'acting' && selected) return `${selected.name}: attack a red enemy, pick a spell, or wait.`
  if (mode.kind === 'targeting' && selected && mode.move !== 'attack' && isAimed(mode.move)) {
    return `${selected.name}: click an orange tile to aim ${SPELLS[mode.move].name}. Red shows what it will hit.`
  }
  if (mode.kind === 'targeting' && selected) {
    const what = mode.move === 'attack' ? 'attack' : SPELLS[mode.move].name
    return `${selected.name}: click who to ${mode.move === 'attack' ? what : `cast ${what} on`}.`
  }
  return 'Click an adventurer to move them, then act. Grey ones have acted this turn.'
}

/**
 * The gear and stats popup for the adventurer the player picked. It shows
 * while they choose where to walk and what to do (not while they walk),
 * and stays closed after × until another adventurer is picked.
 */
function PickedUnitPopup({ game, battle, controls }: { game: Game; battle: Battle; controls: BattleControls }) {
  const [closedFor, setClosedFor] = useState<string | null>(null)
  const unit = controls.selected
  const adventurer = unit && findAdventurer(game.state.adventurers, unit.id)
  const picking = controls.mode.kind !== 'idle' && controls.mode.kind !== 'walking'
  if (!unit || !adventurer || !picking || closedFor === unit.id || battle.result !== 'fighting') return null
  return <UnitInfoPopup info={unitInfo(adventurer, unit)} onClose={() => setClosedFor(unit.id)} />
}

/** The info for the enemy the player clicked, until × or until it falls. */
function InspectedEnemyPopup({ battle, controls }: { battle: Battle; controls: BattleControls }) {
  const enemy = controls.inspected
  if (!enemy || battle.result !== 'fighting') return null
  return <UnitInfoPopup info={enemyInfo(enemy)} enemy onClose={controls.stopInspecting} />
}

/** What's left of the supplies the party brought: bows use arrows, muskets and mortars gunpowder, spells crystals, miracles reverence. */
function SuppliesLine({ battle }: { battle: Battle }) {
  return (
    <p className="shop-detail kingdom-supplies">
      Supplies:{' '}
      {SUPPLY_KINDS.map((kind) => (
        <ResourceAmount key={kind} kind={kind} amount={battle.supplies[kind]} />
      ))}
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
            <span>
              HP {unit.hp} / {unit.maxHp}
              {unit.maxMp > 0 && ` · MP ${unit.mp} / ${unit.maxMp}`}
              {unit.maxDivinity > 0 && ` · Divinity ${unit.divinity} / ${unit.maxDivinity}`}
            </span>
          </li>
        ))}
    </ul>
  )
}

function BattleLog({ lines }: { lines: string[] }) {
  return (
    <div className="story-outcome battle-log" aria-live="polite">
      {lines.slice(-LOG_SHOWN).map((line, index) => (
        <p key={`${lines.length}-${index}`}>{line}</p>
      ))}
    </div>
  )
}

/** Pressing Escape goes back a step, like right-clicking. */
function useEscapeGoesBack(controls: BattleControls): void {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') controls.back()
    }
    window.addEventListener('keydown', onKey)
    // Remove the listener when the screen goes away (or before adding a fresh one).
    return () => window.removeEventListener('keydown', onKey)
  }, [controls])
}
