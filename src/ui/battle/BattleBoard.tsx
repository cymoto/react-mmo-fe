/**
 * The grid: terrain tiles (grassy plains, mountains, lakes, forests) with highlights
 * on top (blue where the picked adventurer can walk, red where the current
 * move can be used, orange where an aimed spell can be aimed), the gold
 * arrow, and the units drawn on top of it all.
 *
 * The tiles are a CSS grid of divs. The arrow and the units sit on top with
 * "position: absolute", placed by percent so the board can be any width.
 * On a big map the board keeps a minimum tile size and scrolls sideways.
 * Which classes each tile and unit get is worked out in boardLook.ts.
 */
import type { CSSProperties, MouseEvent } from 'react'
import type { Battle } from '../../battle/battleState'
import { enemyTurnOrder } from '../../battle/enemyPhase'
import { tileKey, type Tile } from '../../battle/grid'
import type { BattleUnit } from '../../battle/units'
import { playsWalk } from './battleModes'
import { unitTitle } from './battleText'
import { allTiles, arrowPoints, enemyTurnNumber, parryKey, partyIndexOf, poolBars, tileClass, unitBox, unitClasses, unitsOnBoard } from './boardLook'
import { AimCard } from './AimCard'
import { BarrierShield } from './BarrierShield'
import { CastCard } from './CastCard'
import { DeterminationBubble } from './DeterminationBubble'
import { StrikeCard } from './StrikeCard'
import { ParryCard, SceneCard } from './FightCard'
import { useSceneQueue } from './useSceneQueue'
import type { BattleControls } from './useBattleControls'
import { UnitSprite } from './UnitSprite'
import { PoisonMark } from './PoisonMark'
import { SlowMark } from './SlowMark'

/** The colour of the gold arrow and its head. */
const ARROW_GOLD = '#f5c542'

export function BattleBoard({ battle, controls }: { battle: Battle; controls: BattleControls }) {
  const { cols, rows } = battle.map
  // Right-click goes back a step instead of opening the browser's menu.
  const backOnRightClick = (event: MouseEvent) => {
    event.preventDefault()
    controls.back()
  }
  // The frame holds a box that scrolls sideways when the board is wider than the screen
  // (a big map with tiles kept at a usable size, see .board in index.css), and the fight
  // cards, which cover the part of the board you can see rather than the whole wide board.
  return (
    // "--board-cols" is a CSS variable: index.css uses it for the board's minimum width and the room kept round it.
    <div className="board-frame" style={{ '--board-cols': cols } as CSSProperties}>
      <div className="board-scroll">
        <div
          className="board"
          style={{ gridTemplateColumns: `repeat(${cols}, 1fr)`, aspectRatio: `${cols} / ${rows}` }}
          onPointerLeave={controls.leaveBoard}
          onContextMenu={backOnRightClick}
        >
          {allTiles(cols, rows).map((tile) => (
            <BoardTile key={tileKey(tile)} tile={tile} battle={battle} controls={controls} />
          ))}
          <PathArrow path={controls.arrow} cols={cols} rows={rows} />
          <BoardUnits battle={battle} controls={controls} />
        </div>
      </div>
      <FightCards battle={battle} controls={controls} />
    </div>
  )
}

/** One square of the grid. It tells the controls when the mouse comes onto it and when it's clicked. */
function BoardTile({ tile, battle, controls }: { tile: Tile; battle: Battle; controls: BattleControls }) {
  return <div className={tileClass(battle, controls, tile)} onPointerEnter={() => controls.hoverTile(tile)} onClick={() => controls.clickTile(tile)} />
}

/** Everyone standing on the board, plus fallen allies lying where they fell. */
function BoardUnits({ battle, controls }: { battle: Battle; controls: BattleControls }) {
  // Worked out once for the whole board: the enemies number their turns from it.
  const turnOrder = enemyTurnOrder(battle)
  return (
    <>
      {unitsOnBoard(battle).map((unit) => (
        <UnitOnBoard key={unit.id} unit={unit} battle={battle} controls={controls} turnOrder={turnOrder} />
      ))}
    </>
  )
}

/**
 * The fight card over the board: first each new attack plays in turn, then a parry
 * that's waiting gets its card. While a card is up it covers the board, so nothing
 * else can be clicked.
 */
function FightCards({ battle, controls }: { battle: Battle; controls: BattleControls }) {
  const scene = useSceneQueue(battle)
  if (scene) return <SceneCard key={scene.id} battle={battle} scene={scene} controls={controls} />
  // A spell waiting on the casting game (see CastCard.tsx).
  if (controls.casting) return <CastCard battle={battle} cast={controls.casting} controls={controls} />
  // A ranged attack waiting on the aiming game (see AimCard.tsx).
  if (controls.shot) return <AimCard battle={battle} shot={controls.shot} controls={controls} />
  // A melee attack waiting on the strike game (see StrikeCard.tsx).
  if (controls.strike) return <StrikeCard battle={battle} pending={controls.strike} controls={controls} />
  // The key gives each new parry a fresh card (a fresh jump, fresh presses and a fresh clock):
  // when a component's key changes, React throws the old one away and starts a new one.
  if (battle.parry) return <ParryCard key={parryKey(battle)} battle={battle} parry={battle.parry} controls={controls} />
  return null
}

/** One unit, with a small HP bar under it (and MP / Divinity bars while they aren't full). Greyed out once it has acted. */
function UnitOnBoard({ unit, battle, controls, turnOrder }: { unit: BattleUnit; battle: Battle; controls: BattleControls; turnOrder: string[] }) {
  const { cols, rows } = battle.map
  return (
    <div className={unitClasses(battle, unit, controls.selected?.id)} title={unitTitle(unit)} style={unitBox(controls.drawnTile(unit), cols, rows)}>
      {/* The adventurer picked to move plays the walk row (until they stop walking); everyone else stands idle. */}
      <UnitSprite unit={unit} partyIndex={partyIndexOf(battle, unit.id)} gear={controls.gearOf(unit)} row={playsWalk(controls.mode, unit) ? 'walk' : 'idle'} />
      {/* A green tint and drip on a unit a giant spider has poisoned. */}
      <PoisonMark unit={unit} />
      {/* An icy tint and a snowflake on a unit an ice drake has slowed. */}
      <SlowMark unit={unit} />
      {/* Enemies show when they act on their turn: 1 goes first. */}
      {unit.side === 'enemy' && <span className="unit-turn-order">{enemyTurnNumber(turnOrder, unit.id)}</span>}
      {/* A see-through shield over anyone whose Barrier is up, until it wears off (it goes under the HP bar). */}
      <BarrierShield unit={unit} />
      <HpBar unit={unit} />
      <PoolBars unit={unit} />
      {/* A "..." speech bubble while the Determination miracle is up (see DeterminationBubble.tsx). */}
      <DeterminationBubble unit={unit} />
    </div>
  )
}

/** The small bar under a unit: its width is the share of HP left. */
function HpBar({ unit }: { unit: BattleUnit }) {
  return (
    <div className="unit-hp">
      <div style={{ width: `${(unit.hp * 100) / unit.maxHp}%` }} />
    </div>
  )
}

/**
 * The MP (blue) and Divinity (gold) bars under the HP bar. boardLook.ts decides which show:
 * only for pools the unit uses (it knows a spell / a miracle), and only while not full.
 * React draws one bar per item in the list; `key` lets React tell the bars apart between redraws.
 */
function PoolBars({ unit }: { unit: BattleUnit }) {
  return (
    <>
      {poolBars(unit).map((bar) => (
        <div key={bar.pool} className={`unit-pool unit-pool-${bar.pool}`}>
          <div style={{ width: `${bar.percent}%` }} />
        </div>
      ))}
    </>
  )
}

/** The gold arrow, as a line through the middle of each tile on the path, with a head at the end. */
function PathArrow({ path, cols, rows }: { path: Tile[]; cols: number; rows: number }) {
  // A path of one tile is just where the adventurer stands: nothing to draw yet.
  if (path.length < 2) return null
  return (
    <svg className="arrow-layer" viewBox={`0 0 ${cols} ${rows}`} aria-hidden="true">
      <defs>
        <marker id="arrow-head" viewBox="0 0 4 4" refX={2} refY={2} markerWidth={2.4} markerHeight={2.4} orient="auto">
          <path d="M0,0 L4,2 L0,4 z" fill={ARROW_GOLD} />
        </marker>
      </defs>
      <polyline
        points={arrowPoints(path)}
        fill="none"
        stroke={ARROW_GOLD}
        strokeWidth={0.22}
        strokeLinejoin="round"
        strokeLinecap="round"
        markerEnd="url(#arrow-head)"
      />
    </svg>
  )
}
