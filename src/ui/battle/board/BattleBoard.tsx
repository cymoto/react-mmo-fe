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
 *
 * After an adventurer walks, the action popup (ActionPopup.tsx) shows beside them, on the
 * board. The board also listens to the keyboard (useBattleKeys.ts), except while a fight card is up.
 */
import type { CSSProperties, MouseEvent } from 'react'
import type { Battle } from '../../../battle/battleState'
import type { FightScene } from '../../../battle/scenes/scenes'
import { ActionPopup } from '../ActionPopup'
import { useBattleKeys } from '../controls/useBattleKeys'
import { tileKey, type Tile } from '../../../battle/grid'
import type { BattleUnit } from '../../../battle/units'
import { playsWalk } from '../controls/battleModes'
import { unitTitle } from '../battleText'
import { allTiles, parryKey, partyIndexOf, poolBars, tileClass, unitBox, unitClasses, unitsOnBoard } from './boardLook'
import { AimCard } from '../minigames/aim/AimCard'
import { PathArrow } from './PathArrow'
import { BarrierShield } from '../effects/BarrierShield'
import { CastCard } from '../minigames/spell/CastCard'
import { DeterminationBubble } from './DeterminationBubble'
import { StrikeCard } from '../minigames/strike/StrikeCard'
import { ParryCard, SceneCard } from '../fightCard/FightCard'
import { useSceneQueue } from './useSceneQueue'
import type { BattleControls } from '../controls/useBattleControls'
import { UnitSprite } from '../units/UnitSprite'
import { PoisonMark } from './PoisonMark'
import { SlowMark } from './SlowMark'

export function BattleBoard({ battle, controls }: { battle: Battle; controls: BattleControls }) {
  const { cols, rows } = battle.map
  // The fight scene playing now, if any (it covers the board, so the keys wait for it too).
  const scene = useSceneQueue(battle)
  useBattleKeys(battle, controls, scene !== null || isCardUp(battle, controls))
  // Right-click goes back a step instead of opening the browser's menu.
  const backOnRightClick = (event: MouseEvent) => {
    event.preventDefault()
    controls.back()
  }
  // The frame holds a box that scrolls sideways when the board is wider than the screen
  // (a big map with tiles kept at a usable size, see .board in board.css), and the fight
  // cards, which cover the part of the board you can see rather than the whole wide board.
  return (
    // "--board-cols" is a CSS variable: board.css uses it for the board's minimum width and the room kept round it.
    <div className="board-frame" style={{ '--board-cols': cols } as CSSProperties}>
      <div className="board-scroll">
        <div
          className="board"
          // A name for the smoke tests (see smoke/README.md), like every data-testid in this file.
          data-testid="battle-board"
          style={{ gridTemplateColumns: `repeat(${cols}, 1fr)`, aspectRatio: `${cols} / ${rows}` }}
          onPointerLeave={controls.leaveBoard}
          onContextMenu={backOnRightClick}
        >
          {allTiles(cols, rows).map((tile) => (
            <BoardTile key={tileKey(tile)} tile={tile} battle={battle} controls={controls} />
          ))}
          <PathArrow path={controls.arrow} cols={cols} rows={rows} />
          <BoardUnits battle={battle} controls={controls} />
          {showsPopup(battle, controls) && <ActionPopup unit={controls.selected!} battle={battle} popup={controls.popup} />}
        </div>
      </div>
      <FightCards battle={battle} scene={scene} controls={controls} />
    </div>
  )
}

/** True while a quick-time card or the parry is up, or the battle is over: then the grid's keys do nothing. */
function isCardUp(battle: Battle, controls: BattleControls): boolean {
  return battle.result !== 'fighting' || battle.parry !== null || controls.casting !== null || controls.shot !== null || controls.strike !== null
}

/** The popup shows once the picked adventurer has walked and is choosing what to do (not while they pick a target). */
export function showsPopup(battle: Battle, controls: BattleControls): boolean {
  return battle.result === 'fighting' && controls.mode.kind === 'acting' && controls.selected !== undefined
}

/** One square of the grid. It tells the controls when the mouse comes onto it and when it's clicked. */
function BoardTile({ tile, battle, controls }: { tile: Tile; battle: Battle; controls: BattleControls }) {
  return <div className={tileClass(battle, controls, tile)} data-testid="battle-tile" onPointerEnter={() => controls.hoverTile(tile)} onClick={() => controls.clickTile(tile)} />
}

/** Everyone standing on the board, plus fallen allies lying where they fell. */
function BoardUnits({ battle, controls }: { battle: Battle; controls: BattleControls }) {
  return (
    <>
      {unitsOnBoard(battle).map((unit) => (
        <UnitOnBoard key={unit.id} unit={unit} battle={battle} controls={controls} />
      ))}
    </>
  )
}

/**
 * The fight card over the board: first each new attack plays in turn, then a parry
 * that's waiting gets its card. While a card is up it covers the board, so nothing
 * else can be clicked.
 */
function FightCards({ battle, scene, controls }: { battle: Battle; scene: FightScene | null; controls: BattleControls }) {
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

/**
 * One unit, with a small HP bar laid over the bottom of its sprite (and MP / Divinity bars while
 * they aren't full). Greyed out once it has acted. The bars float on top (see UnitBars), so the
 * sprite gets the whole tile instead of being squashed to make room for them.
 */
function UnitOnBoard({ unit, battle, controls }: { unit: BattleUnit; battle: Battle; controls: BattleControls }) {
  const { cols, rows } = battle.map
  return (
    <div
      className={unitClasses(battle, unit, controls.selected?.id)}
      title={unitTitle(unit)}
      style={unitBox(controls.drawnTile(unit), cols, rows)}
      // For the smoke tests: which side the unit is on, and its structure (a cart or a door) if it is one.
      data-testid="battle-unit"
      data-side={unit.side}
      data-structure={unit.structure ?? undefined}
    >
      {/* The adventurer picked to move plays the walk row (until they stop walking); everyone else stands idle. */}
      <UnitSprite unit={unit} partyIndex={partyIndexOf(battle, unit.id)} gear={controls.gearOf(unit)} row={playsWalk(controls.mode, unit) ? 'walk' : 'idle'} />
      {/* A green tint and drip on a unit a giant spider has poisoned. */}
      <PoisonMark unit={unit} />
      {/* An icy tint and a snowflake on a unit an ice drake has slowed. */}
      <SlowMark unit={unit} />
      {/* A see-through shield over anyone whose Barrier is up, until it wears off (it goes under the HP bar). */}
      <BarrierShield unit={unit} />
      <UnitBars unit={unit} />
      {/* A "..." speech bubble while the Determination miracle is up (see DeterminationBubble.tsx). */}
      <DeterminationBubble unit={unit} />
    </div>
  )
}

/**
 * The HP bar and any MP / Divinity bars, stacked in one little box. The CSS (.unit-bars in
 * board.css) pins that box over the bottom of the sprite with `position: absolute`, which takes
 * it out of the normal layout: the sprite no longer has to share the tile's height with it.
 */
function UnitBars({ unit }: { unit: BattleUnit }) {
  return (
    <div className="unit-bars">
      <HpBar unit={unit} />
      <PoolBars unit={unit} />
    </div>
  )
}

/** The small HP bar: its width is the share of HP left. */
function HpBar({ unit }: { unit: BattleUnit }) {
  return (
    <div className="unit-hp">
      <div style={{ width: `${(unit.hp * 100) / unit.maxHp}%` }} />
    </div>
  )
}

/**
 * The MP (blue) and Divinity (gold) bars, stacked under the HP bar. boardLook.ts decides which show:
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
