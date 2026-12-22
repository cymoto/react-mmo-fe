/**
 * The grid: terrain tiles (grassy plains, mountains, lakes, forests) with highlights
 * on top (blue where the picked adventurer can walk, red where the current
 * move can be used, orange where an aimed spell can be aimed), the gold
 * arrow, and the units drawn on top of it all.
 *
 * The tiles are a CSS grid of divs. The arrow and the units sit on top with
 * "position: absolute", placed by percent so the board can be any width.
 */
import { hasBarrier } from '../../battle/barrier'
import { enemyTurnOrder } from '../../battle/enemyPhase'
import type { Battle } from '../../battle/battleState'
import { isForest, isLake, isWall, tileKey, type Tile } from '../../battle/grid'
import { isIce } from '../../battle/iceWall'
import type { BattleUnit } from '../../battle/units'
import { ParryCard, SceneCard } from './FightCard'
import { useSceneQueue } from './useSceneQueue'
import type { BattleControls } from './useBattleControls'
import { UnitSprite } from './UnitSprite'

export function BattleBoard({ battle, controls }: { battle: Battle; controls: BattleControls }) {
  const { cols, rows } = battle.map
  return (
    <div
      className="board"
      style={{ gridTemplateColumns: `repeat(${cols}, 1fr)`, aspectRatio: `${cols} / ${rows}` }}
      onPointerLeave={controls.leaveBoard}
      // Right-click goes back a step instead of opening the browser's menu.
      onContextMenu={(event) => {
        event.preventDefault()
        controls.back()
      }}
    >
      {allTiles(cols, rows).map((tile) => (
        <div
          key={tileKey(tile)}
          className={tileClass(battle, controls, tile)}
          onPointerEnter={() => controls.hoverTile(tile)}
          onClick={() => controls.clickTile(tile)}
        />
      ))}
      <PathArrow path={controls.arrow} cols={cols} rows={rows} />
      {battle.units
        .filter((unit) => unit.hp > 0 || isLyingAlly(battle, unit))
        .map((unit) => (
          <UnitOnBoard key={unit.id} unit={unit} battle={battle} controls={controls} />
        ))}
      <FightCards battle={battle} controls={controls} />
    </div>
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
  // The key gives each new parry a fresh card (a fresh jump, fresh presses and a fresh clock).
  if (battle.parry) return <ParryCard key={parryKey(battle)} battle={battle} parry={battle.parry} controls={controls} />
  return null
}

/**
 * Different for every parry, so each gets a fresh prompt: within one enemy turn each attacker
 * goes once, and the enemies still to act get fewer each time. (The log can't be used: it stops
 * growing once it holds LOG_LINES_KEPT lines.)
 */
function parryKey(battle: Battle): string {
  const { attackerId, targetId, enemiesLeft } = battle.parry!
  return `${battle.turn}-${attackerId}-${targetId}-${enemiesLeft.length}`
}

/** Every tile, row by row, the order a CSS grid fills them in. */
function allTiles(cols: number, rows: number): Tile[] {
  const tiles: Tile[] = []
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) tiles.push({ x, y })
  return tiles
}

/** The tile's terrain picture, plus a highlight if it has one. Ice from an Ice Wall is a wall too, but drawn as ice. */
function tileClass(battle: Battle, controls: BattleControls, tile: Tile): string {
  if (isIce(battle, tile)) return 'tile tile-ice'
  if (isWall(battle.map, tile)) return 'tile tile-mountain'
  const terrain = isLake(battle.map, tile) ? 'tile tile-lake' : isForest(battle.map, tile) ? 'tile tile-forest' : 'tile'
  const highlight = highlightClass(battle, controls, tile)
  return highlight ? `${terrain} ${highlight}` : terrain
}

/** Red for a target (or a tile an aimed spell would hit), teal for someone to heal, orange to aim at, blue to walk to. */
function highlightClass(battle: Battle, controls: BattleControls, tile: Tile): string | null {
  const key = tileKey(tile)
  if (controls.aimHits.has(key)) return 'tile-target'
  if (controls.aimable.has(key)) return 'tile-aim'
  // Targets are living units, or a fallen ally while Revive is being cast.
  const target = battle.units.find((unit) => controls.targets.has(unit.id) && tileKey(unit.tile) === key)
  if (target) return target.side === 'enemy' ? 'tile-target' : 'tile-heal'
  if (controls.reachable.has(key)) return 'tile-reach'
  return null
}

/** True for an ally who has fallen, on a tile nobody stands on now (only they can be revived, see revive.ts). */
function isLyingAlly(battle: Battle, unit: BattleUnit): boolean {
  const someoneThere = battle.units.some((other) => other.hp > 0 && tileKey(other.tile) === tileKey(unit.tile))
  return unit.side === 'party' && unit.hp <= 0 && !someoneThere
}

/** One unit, with a small HP bar under it. Greyed out once it has acted. */
function UnitOnBoard({ unit, battle, controls }: { unit: BattleUnit; battle: Battle; controls: BattleControls }) {
  const tile = controls.drawnTile(unit)
  const { cols, rows } = battle.map
  const partyIndex = battle.units.filter((u) => u.side === 'party').findIndex((u) => u.id === unit.id)
  const classes = ['unit', unit.side === 'enemy' ? 'unit-enemy' : '']
  if (controls.selected?.id === unit.id || battle.parry?.targetId === unit.id) classes.push('unit-selected')
  if (unit.side === 'party' && unit.acted && unit.hp > 0) classes.push('unit-done')
  // A fallen ally lies faded where they fell, so Revive can be cast on them.
  if (unit.hp <= 0) classes.push('unit-fallen')
  // A teal glow around anyone with a Barrier miracle up (see barrier.ts).
  if (hasBarrier(unit)) classes.push('unit-barrier')
  return (
    <div
      className={classes.join(' ')}
      title={`${unit.name}: ${unit.hp} / ${unit.maxHp} HP${hasBarrier(unit) ? `, Barrier for ${unit.barrierTurns} more turns` : ''}`}
      style={{ left: `${(tile.x * 100) / cols}%`, top: `${(tile.y * 100) / rows}%`, width: `${100 / cols}%`, height: `${100 / rows}%` }}
    >
      {/* The adventurer walking along the arrow plays the walk row; everyone else stands idle. */}
      <UnitSprite unit={unit} partyIndex={partyIndex} gear={controls.gearOf(unit)} row={isWalking(controls, unit) ? 'walk' : 'idle'} />
      {/* Enemies show when they act on their turn: 1 goes first. */}
      {unit.side === 'enemy' && <span className="unit-turn-order">{enemyTurnOrder(battle).indexOf(unit.id) + 1}</span>}
      <div className="unit-hp">
        <div style={{ width: `${(unit.hp * 100) / unit.maxHp}%` }} />
      </div>
    </div>
  )
}

/** True while this adventurer is stepping along the arrow. */
function isWalking(controls: BattleControls, unit: BattleUnit): boolean {
  return controls.mode.kind === 'walking' && controls.mode.unit === unit.id
}

/** The gold arrow, as a line through the middle of each tile on the path, with a head at the end. */
function PathArrow({ path, cols, rows }: { path: Tile[]; cols: number; rows: number }) {
  if (path.length < 2) return null
  const points = path.map((tile) => `${tile.x + 0.5},${tile.y + 0.5}`).join(' ')
  return (
    <svg className="arrow-layer" viewBox={`0 0 ${cols} ${rows}`} aria-hidden="true">
      <defs>
        <marker id="arrow-head" viewBox="0 0 4 4" refX={2} refY={2} markerWidth={2.4} markerHeight={2.4} orient="auto">
          <path d="M0,0 L4,2 L0,4 z" fill="#f5c542" />
        </marker>
      </defs>
      <polyline
        points={points}
        fill="none"
        stroke="#f5c542"
        strokeWidth={0.22}
        strokeLinejoin="round"
        strokeLinecap="round"
        markerEnd="url(#arrow-head)"
      />
    </svg>
  )
}
