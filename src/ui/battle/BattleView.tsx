/**
 * The battle screen at a quest's battle stop: what to do now, the grid, the
 * picked adventurer's gear and stats popup, their menu, the party's HP, MP
 * and Divinity, End turn, and the battle log.
 */
import { useEffect, useState } from 'react'
import { findAdventurer } from '../../game/adventurers'
import type { Battle } from '../../game/battle/battleState'
import { isAimed, SPELLS } from '../../game/battle/spells'
import { unitInfo } from '../../game/battle/unitInfo'
import type { ActiveQuest } from '../../game/questRun'
import type { Game } from '../useGame'
import { ActionMenu } from './ActionMenu'
import { BattleBoard } from './BattleBoard'
import { UnitInfoPopup } from './UnitInfoPopup'
import { useBattleControls, type BattleControls } from './useBattleControls'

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
      <div className="board-area">
        <BattleBoard battle={battle} controls={controls} />
        <PickedUnitPopup game={game} battle={battle} controls={controls} />
      </div>
      {showMenu && <ActionMenu unit={controls.selected!} battle={battle} controls={controls} />}
      <PartyBars battle={battle} />
      {fighting && (
        <div className="button-row">
          <span className="shop-detail">Turn {battle.turn}. Esc or right-click goes back a step.</span>
          <button type="button" className="buy-button" onClick={controls.endTurn} disabled={controls.mode.kind === 'walking' || battle.parry !== null}>
            End turn
          </button>
        </div>
      )}
      <BattleLog lines={battle.log} />
    </div>
  )
}

/** One line telling the player what they can do right now. */
function statusLine(battle: Battle, controls: BattleControls): string {
  if (battle.result === 'won') return 'Victory!'
  if (battle.result === 'lost') return 'Defeat.'
  if (battle.parry) return 'Parry! Press the arrows in order (arrow keys or WASD) before the bar runs out.'
  const { mode, selected } = controls
  if (mode.kind === 'moving' && selected) {
    return `${selected.name}: ${controls.arrow.length - 1} of ${selected.moveRange} moves. Click a blue tile to walk there.`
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
  // Put the popup on the half of the board the adventurer isn't standing on.
  const unitOnRight = unit.tile.x >= battle.map.cols / 2
  return <UnitInfoPopup info={unitInfo(adventurer, unit)} onLeftSide={unitOnRight} onClose={() => setClosedFor(unit.id)} />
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
