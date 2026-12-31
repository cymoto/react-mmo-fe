/**
 * Playing the battle from the keyboard, as plain functions: where the arrow keys
 * (or WASD) move the "hovered" tile, and who Tab picks next. useBattleKeys.ts
 * turns key presses into these, then hands the tile to the same hoverTile /
 * clickTile the mouse uses, so a key press and a mouse move do exactly the same thing.
 *
 * - Picking where to walk: the arrows move the end of the gold arrow from blue tile to blue tile.
 * - Picking who to hit (or heal): the arrows cycle through who can be picked, nearest first,
 *   and the picked one gets the usual forecast (dodge chance and damage).
 * - Fireball and Ice Wall: the arrows move a ground cursor that starts on the caster and
 *   can't go past the spell's range. The board shows the 3 x 3 square (or the ice) it would hit.
 * - Lightning Bolt: the arrows pick one of the four ways to shoot.
 * - Noelani's Dash: the cursor starts on her, and the arrows hop it to the nearest tile she could land on that way.
 * - Vairess's Fairydust and Blink: a ground cursor like Fireball's, starting on her, out to the talent's reach.
 */
import { findUnit, livingUnits, type Battle } from '../../../battle/battleState'
import { distance, isInside, sameTile, tileKey, type BattleMap, type Tile } from '../../../battle/grid'
import type { Reachable } from '../../../battle/board/paths'
import { isStructure } from '../../../battle/board/structures'
import { isAimed, SPELLS } from '../../../battle/magic/spells'
import { walkRangeLeft } from '../../../battle/board/walkRange'
import type { BattleUnit } from '../../../battle/units'
import { stepToward, type Direction } from '../../shared/keyboard/keys'
import { isSpellMove, isTalentMove, type Mode, type Move } from './battleModes'
import { BLINK_RANGE, FAIRYDUST_RANGE } from '../../../config/faeTalents'
import { targetIds } from './battleTargets'
import { dashLandings } from '../../../uniqueHeroes/combat/dash'
import { dashOf } from '../../../uniqueHeroes/combat/uniqueHeroUnit'

/** The units these ids belong to, nearest to `unit` first (ties go top row first, then left to right). */
export const targetOrder = (battle: Battle, unit: BattleUnit, ids: Set<string>): BattleUnit[] => {
  const targets = [...ids].map((id) => findUnit(battle, id)).filter((target): target is BattleUnit => target !== undefined)
  return targets.sort((a, b) => distance(unit.tile, a.tile) - distance(unit.tile, b.tile) || a.tile.y - b.tile.y || a.tile.x - b.tile.x)
}

/** +1 (the next one) for right and down, -1 (the one before) for left and up. */
const cycleStep = (direction: Direction): number => {
  return direction === 'right' || direction === 'down' ? 1 : -1
}

/**
 * The tile of the next target in `order` after the one on `hover` (or the one before it),
 * wrapping round the ends. With none picked yet it's the nearest. Undefined when there are no targets.
 */
export const cycledTargetTile = (order: BattleUnit[], hover: Tile | undefined, direction: Direction): Tile | undefined => {
  if (order.length === 0) return undefined
  const current = hover ? order.findIndex((target) => sameTile(target.tile, hover)) : -1
  if (current === -1) return order[0].tile
  // The extra "+ order.length" keeps the remainder positive when going back past the first one.
  return order[(current + cycleStep(direction) + order.length) % order.length].tile
}

/** The ground cursor one tile that way, unless that would leave the map or go past `range` steps from `origin`. */
export const groundCursorStep = (cursor: Tile, direction: Direction, origin: Tile, range: number, map: BattleMap): Tile => {
  const next = stepToward(cursor, direction)
  return isInside(map, next) && distance(origin, next) <= range ? next : cursor
}

/** For a line spell: the tile beside the caster that way. It only says which way to shoot (see aimedSpells.ts). */
export const lineAimTile = (origin: Tile, direction: Direction): Tile => {
  return stepToward(origin, direction)
}

/**
 * The end of the gold arrow moved that way: to the nearest blue (reachable) tile in a straight
 * line, at most `maxSteps` away, so it hops over an ally standing in the way. Stays put when there's none.
 */
export const walkCursorStep = (tip: Tile, direction: Direction, reachable: Reachable, maxSteps: number): Tile => {
  let tile = tip
  for (let step = 0; step < maxSteps; step++) {
    tile = stepToward(tile, direction)
    if (reachable.has(tileKey(tile))) return tile
  }
  return tip
}

/** How a move is aimed with the keyboard: at a unit, with a ground cursor, by picking a way, or (Dash) hopping between landing tiles. */
const aimStyle = (move: Move): 'unit' | 'ground' | 'line' | 'dash' => {
  if (move === 'dash') return 'dash'
  if (isTalentMove(move)) return 'ground'
  if (!isSpellMove(move) || !isAimed(move)) return 'unit'
  return SPELLS[move].targets === 'line' ? 'line' : 'ground'
}

/**
 * The mode right after picking Attack or a spell from the popup: picking who it's for, already
 * on the nearest target (so its forecast shows at once). Fireball's cursor starts on the caster;
 * Lightning Bolt waits for an arrow to say which way.
 */
export const startTargeting = (battle: Battle, unit: BattleUnit, move: Move): Extract<Mode, { kind: 'targeting' }> => {
  const mode: Extract<Mode, { kind: 'targeting' }> = { kind: 'targeting', unit: unit.id, move }
  const style = aimStyle(move)
  if (style === 'ground' || style === 'dash') return { ...mode, hover: unit.tile }
  if (style === 'line') return mode
  return { ...mode, hover: cycledTargetTile(targetOrder(battle, unit, targetIds(battle, mode, unit)), undefined, 'right') }
}

/**
 * The tile an arrow key (or WASD) moves the hover to, or null when it does nothing here
 * (nobody picked, mid-walk, or the menu is up: the popup's own cursor handles that).
 */
export const hoverAfterDirection = (battle: Battle, mode: Mode, unit: BattleUnit | undefined, reachable: Reachable, direction: Direction): Tile | null => {
  if (!unit) return null
  if (mode.kind === 'moving') return walkCursorStep(mode.path[mode.path.length - 1], direction, reachable, walkRangeLeft(unit) + 1)
  if (mode.kind !== 'targeting') return null
  const style = aimStyle(mode.move)
  if (style === 'line') return lineAimTile(unit.tile, direction)
  if (style === 'dash') return dashCursorStep(battle, unit, mode.hover ?? unit.tile, direction)
  if (style === 'ground' && isTalentMove(mode.move)) return groundCursorStep(mode.hover ?? unit.tile, direction, unit.tile, talentReach(mode.move), battle.map)
  if (style === 'ground' && isSpellMove(mode.move)) return groundCursorStep(mode.hover ?? unit.tile, direction, unit.tile, SPELLS[mode.move].range, battle.map)
  return cycledTargetTile(targetOrder(battle, unit, targetIds(battle, mode, unit)), mode.hover, direction) ?? null
}

/** How far from her the ground cursor goes for an aimed Fae talent: Fairydust's range, or Blink's. */
const talentReach = (talent: 'fairydust' | 'blink'): number => {
  return talent === 'fairydust' ? FAIRYDUST_RANGE : BLINK_RANGE
}

/**
 * Dash's cursor moved that way: to the nearest tile she could land on in a straight line (hopping over
 * enemies and lakes in between), or it stays put when there's none. It can cross her own tile, so from one
 * end of a line it can go all the way back to the other end (twice the Dash's reach).
 */
export const dashCursorStep = (battle: Battle, unit: BattleUnit, cursor: Tile, direction: Direction): Tile => {
  const landings: Reachable = new Map(dashLandings(battle, unit).map((tile) => [tileKey(tile), [tile]]))
  return walkCursorStep(cursor, direction, landings, (dashOf(unit)?.maxTiles ?? 0) * 2)
}

/** The standing adventurers (and troops) who haven't moved or acted this turn, in the battle's order. */
export const readyToMove = (battle: Battle): BattleUnit[] => {
  return livingUnits(battle, 'party').filter((unit) => !unit.moved && !unit.acted && !isStructure(unit))
}

/**
 * Tab (step +1) or Shift+Tab (step -1): the next (or previous) adventurer who can still move,
 * after the one with id `currentId`, wrapping round. With nobody picked, the first (or last) one.
 * Undefined when nobody can move.
 */
export const switchedUnit = (battle: Battle, currentId: string | null, step: 1 | -1): BattleUnit | undefined => {
  const ready = readyToMove(battle)
  if (ready.length === 0) return undefined
  const current = ready.findIndex((unit) => unit.id === currentId)
  if (current === -1) return step === 1 ? ready[0] : ready[ready.length - 1]
  return ready[(current + step + ready.length) % ready.length]
}
