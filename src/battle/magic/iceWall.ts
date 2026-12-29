/**
 * Ice Wall: a spell that raises a short wall of ice.
 *
 * The caster picks an empty tile within range that they can see. Ice rises
 * there and on the tiles on either side of it, across the way from the
 * caster: aimed to the left or right, the wall stands up and down; aimed up
 * or down, it lies left to right. Tiles with someone on them, mountains and
 * lakes get no ice.
 *
 * Ice is a wall like a mountain: nobody can walk onto it, and shots and
 * spells can't pass it. It melts at the start of your turn after
 * ICE_WALL_TURNS enemy turns. The numbers are in src/config/spells.ts.
 *
 * The ice tiles are added to the map's walls, so every rule that already
 * knows about mountains (walking, line of sight) treats them the same. The
 * battle's `ice` list remembers which walls are ice and when each melts.
 */
import { ICE_WALL_LENGTH, ICE_WALL_TURNS } from '../../config/spells'
import { unitAt, type Battle } from '../battleState'
import { isBlocked, isInside, sameTile, type Tile } from '../grid'
import type { BattleUnit } from '../units'

/** One tile of ice, and the turn it melts at the start of. */
export interface IceTile {
  tile: Tile
  meltsOnTurn: number
}

/** True if ice could rise on the tile: on the map, not a mountain or lake, and nobody standing there. */
export const canFreeze = (battle: Battle, tile: Tile): boolean => {
  return isInside(battle.map, tile) && !isBlocked(battle.map, tile) && !unitAt(battle, tile)
}

/** The tiles that would turn to ice if the caster aimed at `at` (none if `at` itself can't freeze). */
export const iceTilesFor = (battle: Battle, caster: BattleUnit, at: Tile): Tile[] => {
  if (!canFreeze(battle, at)) return []
  // The wall is centred on `at` and runs across the caster's line of aim, half its length each way.
  const across = wallDirection(caster.tile, at)
  const half = Math.floor(ICE_WALL_LENGTH / 2)
  const tiles: Tile[] = []
  for (let step = -half; step <= half; step++) tiles.push({ x: at.x + across.x * step, y: at.y + across.y * step })
  return tiles.filter((tile) => canFreeze(battle, tile))
}

/** The ice rises: the tiles become walls until they melt. */
export const raiseIce = (battle: Battle, tiles: Tile[]): Battle => {
  const meltsOnTurn = battle.turn + ICE_WALL_TURNS
  const ice = [...battle.ice, ...tiles.map((tile) => ({ tile, meltsOnTurn }))]
  return { ...battle, ice, map: { ...battle.map, walls: [...battle.map.walls, ...tiles] } }
}

/** Ice whose time is up melts (called at the start of each of your turns). Real mountains stay. */
export const meltIce = (battle: Battle): Battle => {
  const melting = battle.ice.filter((piece) => piece.meltsOnTurn <= battle.turn)
  if (melting.length === 0) return battle
  const ice = battle.ice.filter((piece) => piece.meltsOnTurn > battle.turn)
  const walls = battle.map.walls.filter((wall) => !melting.some((piece) => sameTile(piece.tile, wall)))
  return { ...battle, ice, map: { ...battle.map, walls } }
}

/** True if the tile is ice (not a real mountain). The board draws it differently. */
export const isIce = (battle: Battle, tile: Tile): boolean => {
  return battle.ice.some((piece) => sameTile(piece.tile, tile))
}

/** Which way the wall runs: up and down when aimed mostly left or right of the caster, left to right otherwise. */
const wallDirection = (from: Tile, at: Tile): Tile => {
  return Math.abs(at.x - from.x) >= Math.abs(at.y - from.y) ? { x: 0, y: 1 } : { x: 1, y: 0 }
}
