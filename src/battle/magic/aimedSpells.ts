/**
 * Aimed spells: spells cast at a tile or a direction instead of at one unit.
 *
 * - Fireball ('area'): pick a tile within its range that the caster can see
 *   (no mountain in the way). It hurts every enemy in the 3 x 3 square
 *   centred on that tile. Allies in the square are safe.
 * - Lightning Bolt ('line'): pick a tile straight up, down, left or right of
 *   the caster. The bolt shoots that way for up to its range (8 tiles),
 *   stopping at mountains (it flies over lakes and over a convoy's carts),
 *   and hits the first unit in the way, friend or foe.
 *
 * - Ice Wall ('wall'): pick an empty tile within range that the caster can
 *   see. Ice rises there and beside it (see iceWall.ts). It hurts nobody.
 *
 * The player clicks a tile for all of them: for a line spell, the tile just
 * says which way to shoot.
 */
import { blockDamage } from '../statusEffects/barrier'
import { addLog, afterHurt, findUnit, replaceUnit, unitAt, type Battle } from '../battleState'
import { poweredAmount, rollDamage } from '../attacks/combat'
import type { SeededDice } from '../../core/random'
import { distance, everyTile, hasLineOfSight, isInside, isWall, sameTile, type BattleMap, type Tile } from '../grid'
import { canFreeze, iceTilesFor, raiseIce } from './iceWall'
import { knowsAndCanPay, paidFor, SPELLS, type SpellId } from './spells'
import { spellAmount } from './spellEffects'
import { withDamageTaken } from '../hitPoints'
import { dustMisses, faeTrickSaves } from '../../uniqueHeroes/combat/talents/faeStatuses'
import { isCart } from '../board/structures'
import type { BattleUnit } from '../units'
import { hitTakerOf } from '../../uniqueHeroes/combat/guardLinks'

/** The four straight directions a line spell can go. */
const DIRECTIONS: Tile[] = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
]

/** The 3 x 3 square around a tile, without the parts off the map. */
export const areaTiles = (map: BattleMap, center: Tile): Tile[] => {
  const tiles: Tile[] = []
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) tiles.push({ x: center.x + dx, y: center.y + dy })
  }
  return tiles.filter((tile) => isInside(map, tile))
}

/** The tiles a line spell passes over, one step at a time, stopping at the map's edge or a mountain. */
export const lineTiles = (map: BattleMap, from: Tile, direction: Tile, length = 8): Tile[] => {
  const tiles: Tile[] = []
  for (let step = 1; step <= length; step++) {
    const tile = { x: from.x + direction.x * step, y: from.y + direction.y * step }
    if (!isInside(map, tile) || isWall(map, tile)) break
    tiles.push(tile)
  }
  return tiles
}

/** Every tile the player can click to aim this spell. */
export const aimTiles = (battle: Battle, caster: BattleUnit, spell: SpellId): Tile[] => {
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
export const hitTiles = (battle: Battle, caster: BattleUnit, spell: SpellId, at: Tile): Tile[] => {
  const info = SPELLS[spell]
  if (info.targets === 'area') return areaTiles(battle.map, at)
  if (info.targets === 'wall') return iceTilesFor(battle, caster, at)
  const direction = directionToward(caster.tile, at)
  if (info.targets !== 'line' || !direction) return []
  // The bolt's path, cut short at the first unit it reaches (it flies over carts, see boltStopsAt).
  const path = lineTiles(battle.map, caster.tile, direction, info.range)
  const hitAt = path.findIndex((tile) => boltStopsAt(battle, tile))
  return hitAt === -1 ? path : path.slice(0, hitAt + 1)
}

/** True if a bolt stops on this tile: someone stands there who isn't a convoy cart (bolts fly over carts, like shots do). */
const boltStopsAt = (battle: Battle, tile: Tile): boolean => {
  const standing = unitAt(battle, tile)
  return standing !== undefined && !isCart(standing)
}

/** True if the caster knows the spell, can pay for it, the tile is one they can aim at, and something would be hit (or frozen). */
export const canCastAt = (battle: Battle, caster: BattleUnit, spell: SpellId, at: Tile): boolean => {
  const info = SPELLS[spell]
  const aimable = aimTiles(battle, caster, spell).some((tile) => sameTile(tile, at))
  const doesSomething = info.targets === 'wall' ? iceTilesFor(battle, caster, at).length > 0 : victims(battle, caster, spell, at).length > 0
  return knowsAndCanPay(caster, spell) && aimable && doesSomething
}

/**
 * Casts the spell at the tile (check canCastAt first): pays once, then hurts everyone it hits (or raises ice), and logs it.
 * `power` multiplies each hit's damage (how well the casting game went, see castAttempt.ts).
 */
export const castAt = (battle: Battle, casterId: string, spell: SpellId, at: Tile, dice: SeededDice, power = 1): Battle => {
  const caster = findUnit(battle, casterId)!
  const paid = replaceUnit(battle, paidFor(caster, spell))
  if (SPELLS[spell].targets === 'wall') return castIceWall(paid, battle, caster, spell, at)
  return hitVictims(paid, victims(battle, caster, spell, at), caster, spell, dice, power)
}

/** Ice rises on the wall's tiles (worked out on the battle before casting), and the log says so. */
const castIceWall = (paid: Battle, before: Battle, caster: BattleUnit, spell: SpellId, at: Tile): Battle => {
  return addLog(raiseIce(paid, iceTilesFor(before, caster, at)), `${caster.name} casts ${SPELLS[spell].name}, raising a wall of ice.`)
}

/**
 * Every unit the spell hit takes its own damage roll (see combat.ts), less any Barrier
 * (see barrier.ts). One log line names them all, then each one is checked for falling.
 * Penelope takes the share meant for the ally she guards (so a fireball catching both hits her twice;
 * see uniqueHeroes/combat/guardLinks.ts).
 */
const hitVictims = (battle: Battle, hit: BattleUnit[], caster: BattleUnit, spell: SpellId, dice: SeededDice, power: number): Battle => {
  let next = battle
  const parts: string[] = []
  const hurtIds = new Set<string>()
  for (const meant of hit) {
    // A caster covered in Vairess's Fairydust may miss each one (see uniqueHeroes/combat/talents/faeStatuses.ts).
    if (dustMisses(caster, dice)) {
      parts.push(`missing ${meant.name} in the Fairydust`)
      continue
    }
    const target = hitTakerOf(next, meant)
    const amount = blockDamage(target, rollDamage(poweredAmount(spellAmount(caster, spell, target), power), caster, dice))
    parts.push(hitPart(target, meant, amount))
    next = replaceUnit(next, withDamageTaken(target, amount))
    hurtIds.add(target.id)
  }
  next = addLog(next, `${caster.name} casts ${SPELLS[spell].name}, hitting ${parts.join(', ')}.`)
  for (const id of hurtIds) next = afterHurt(next, findUnit(next, id)!)
  return next
}

/** One victim's words in the spell's log line: "Bran for 5", Vairess slipping away, or Penelope taking it for Bran. */
const hitPart = (target: BattleUnit, meant: BattleUnit, amount: number): string => {
  // Her Fae trick turns a lethal hit into a dodge (withDamageTaken does it; the log says so).
  const took = faeTrickSaves(target, amount) ? `${target.name}, who slips away (Fae trick)` : `${target.name} for ${amount}`
  return target.id === meant.id ? took : `${took} (taking the hit for ${meant.name})`
}

/** Who the spell would hurt: enemies in a fireball's square, or the first unit a bolt reaches. (The casting card shows them too.) */
export const victims = (battle: Battle, caster: BattleUnit, spell: SpellId, at: Tile): BattleUnit[] => {
  const tiles = hitTiles(battle, caster, spell, at)
  const standing = tiles.map((tile) => unitAt(battle, tile)).filter((unit): unit is BattleUnit => unit !== undefined)
  if (SPELLS[spell].targets === 'area') return standing.filter((unit) => unit.side !== caster.side)
  // A bolt hits the first unit on its path, skipping the carts it flew over.
  return standing.filter((unit) => !isCart(unit)).slice(0, 1)
}

/** One step toward `at` if it's straight up, down, left or right of `from`, otherwise null. */
const directionToward = (from: Tile, at: Tile): Tile | null => {
  if (sameTile(from, at) || (from.x !== at.x && from.y !== at.y)) return null
  return { x: Math.sign(at.x - from.x), y: Math.sign(at.y - from.y) }
}

/** Every tile on the map within `range` steps of a tile. */
const tilesWithin = (map: BattleMap, from: Tile, range: number): Tile[] => {
  return everyTile(map).filter((tile) => distance(from, tile) <= range)
}
