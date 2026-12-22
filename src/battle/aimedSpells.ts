/**
 * Aimed spells: spells cast at a tile or a direction instead of at one unit.
 *
 * - Fireball ('area'): pick a tile within its range that the caster can see
 *   (no mountain in the way). It hurts every enemy in the 3 x 3 square
 *   centred on that tile. Allies in the square are safe.
 * - Lightning Bolt ('line'): pick a tile straight up, down, left or right of
 *   the caster. The bolt shoots that way for up to its range (8 tiles),
 *   stopping at mountains (it flies over lakes), and hits the first unit in
 *   the way, friend or foe.
 *
 * - Ice Wall ('wall'): pick an empty tile within range that the caster can
 *   see. Ice rises there and beside it (see iceWall.ts). It hurts nobody.
 *
 * The player clicks a tile for all of them: for a line spell, the tile just
 * says which way to shoot.
 */
import { blockDamage } from './barrier'
import { addLog, afterHurt, findUnit, replaceUnit, type Battle } from './battleState'
import { magicDamageFrom, rollDamage } from './combat'
import type { SeededDice } from '../core/random'
import { distance, hasLineOfSight, isInside, isWall, sameTile, type BattleMap, type Tile } from './grid'
import { canFreeze, iceTilesFor, raiseIce } from './iceWall'
import { SPELLS, type SpellId } from './spells'
import type { BattleUnit } from './units'

/** The four straight directions a line spell can go. */
const DIRECTIONS: Tile[] = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
]

/** The 3 x 3 square around a tile, without the parts off the map. */
export function areaTiles(map: BattleMap, center: Tile): Tile[] {
  const tiles: Tile[] = []
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) tiles.push({ x: center.x + dx, y: center.y + dy })
  }
  return tiles.filter((tile) => isInside(map, tile))
}

/** The tiles a line spell passes over, one step at a time, stopping at the map's edge or a mountain. */
export function lineTiles(map: BattleMap, from: Tile, direction: Tile, length = 8): Tile[] {
  const tiles: Tile[] = []
  for (let step = 1; step <= length; step++) {
    const tile = { x: from.x + direction.x * step, y: from.y + direction.y * step }
    if (!isInside(map, tile) || isWall(map, tile)) break
    tiles.push(tile)
  }
  return tiles
}

/** Every tile the player can click to aim this spell. */
export function aimTiles(battle: Battle, caster: BattleUnit, spell: SpellId): Tile[] {
  const info = SPELLS[spell]
  if (info.targets === 'line') return DIRECTIONS.flatMap((direction) => lineTiles(battle.map, caster.tile, direction, info.range))
  if (info.targets === 'area') {
    // The fireball flies to its centre, so a mountain in the way blocks it (a lake doesn't).
    return tilesWithin(battle.map, caster.tile, info.range).filter((tile) => hasLineOfSight(battle.map, caster.tile, tile))
  }
  if (info.targets === 'wall') {
    return tilesWithin(battle.map, caster.tile, info.range).filter((tile) => canFreeze(battle, tile) && hasLineOfSight(battle.map, caster.tile, tile))
  }
  return []
}

/** The tiles the spell would light up if aimed at `at`: the 3 x 3 square, or the bolt's path up to what it hits. */
export function hitTiles(battle: Battle, caster: BattleUnit, spell: SpellId, at: Tile): Tile[] {
  const info = SPELLS[spell]
  if (info.targets === 'area') return areaTiles(battle.map, at)
  if (info.targets === 'wall') return iceTilesFor(battle, caster, at)
  const direction = directionToward(caster.tile, at)
  if (info.targets !== 'line' || !direction) return []
  const path = lineTiles(battle.map, caster.tile, direction, info.range)
  const hitAt = path.findIndex((tile) => unitOn(battle, tile))
  return hitAt === -1 ? path : path.slice(0, hitAt + 1)
}

/** True if the caster knows the spell, can pay for it, the tile is one they can aim at, and something would be hit (or frozen). */
export function canCastAt(battle: Battle, caster: BattleUnit, spell: SpellId, at: Tile): boolean {
  const info = SPELLS[spell]
  const aimable = aimTiles(battle, caster, spell).some((tile) => sameTile(tile, at))
  const doesSomething = info.targets === 'wall' ? iceTilesFor(battle, caster, at).length > 0 : victims(battle, caster, spell, at).length > 0
  return caster.spells.includes(spell) && caster[info.pays] >= info.cost && aimable && doesSomething
}

/** Casts the spell at the tile (check canCastAt first): pays once, then hurts everyone it hits (or raises ice), and logs it. */
export function castAt(battle: Battle, casterId: string, spell: SpellId, at: Tile, dice: SeededDice): Battle {
  const caster = findUnit(battle, casterId)!
  const info = SPELLS[spell]
  const paid = replaceUnit(battle, { ...caster, [info.pays]: caster[info.pays] - info.cost })
  if (info.targets === 'wall') return addLog(raiseIce(paid, iceTilesFor(battle, caster, at)), `${caster.name} casts ${info.name}, raising a wall of ice.`)
  const hit = victims(battle, caster, spell, at)
  let next = paid
  const parts: string[] = []
  for (const target of hit) {
    // Each unit hit gets its own damage roll (see combat.ts).
    // A Barrier on the unit takes some off (see barrier.ts).
    const amount = blockDamage(target, rollDamage(magicDamageFrom(caster.spellPower, target), caster, dice))
    const hurt = { ...findUnit(next, target.id)!, hp: Math.max(0, target.hp - amount) }
    next = replaceUnit(next, hurt)
    parts.push(`${target.name} for ${amount}`)
  }
  next = addLog(next, `${caster.name} casts ${info.name}, hitting ${parts.join(', ')}.`)
  for (const target of hit) next = afterHurt(next, findUnit(next, target.id)!)
  return next
}

/** Who the spell would hurt: enemies in a fireball's square, or the first unit a bolt reaches. */
function victims(battle: Battle, caster: BattleUnit, spell: SpellId, at: Tile): BattleUnit[] {
  const tiles = hitTiles(battle, caster, spell, at)
  const standing = tiles.map((tile) => unitOn(battle, tile)).filter((unit): unit is BattleUnit => unit !== undefined)
  if (SPELLS[spell].targets === 'area') return standing.filter((unit) => unit.side !== caster.side)
  return standing.slice(0, 1)
}

/** The living unit standing on a tile, if any. */
function unitOn(battle: Battle, tile: Tile): BattleUnit | undefined {
  return battle.units.find((unit) => unit.hp > 0 && sameTile(unit.tile, tile))
}

/** One step toward `at` if it's straight up, down, left or right of `from`, otherwise null. */
function directionToward(from: Tile, at: Tile): Tile | null {
  if (sameTile(from, at) || (from.x !== at.x && from.y !== at.y)) return null
  return { x: Math.sign(at.x - from.x), y: Math.sign(at.y - from.y) }
}

/** Every tile on the map within `range` steps of a tile. */
function tilesWithin(map: BattleMap, from: Tile, range: number): Tile[] {
  const tiles: Tile[] = []
  for (let y = 0; y < map.rows; y++) {
    for (let x = 0; x < map.cols; x++) if (distance(from, { x, y }) <= range) tiles.push({ x, y })
  }
  return tiles
}
