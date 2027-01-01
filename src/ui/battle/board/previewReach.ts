/**
 * Where an enemy's move reaches, for the attack preview (see attackPreview.ts): the tiles tinted
 * red (or green) before its fight card opens, and, for a move that hits an area, the whole area
 * that flashes. Picked by the move's action words from the fight scene ("casts Fireball",
 * "breathes fire", "blows up"), with the same reach rules as the real move.
 */
import { distance, everyTile, isWall, sameTile, type BattleMap, type Tile } from '../../../battle/grid'
import type { Battle } from '../../../battle/battleState'
import { shotTilesFrom } from '../../../battle/attacks/reach'
import { aimTiles, hitTiles } from '../../../battle/magic/aimedSpells'
import { SPELL_IDS, SPELLS, type SpellId } from '../../../battle/magic/spells'
import { BREATH_DIRECTIONS, breathSquare } from '../../../battle/abilities/flameBreath'
import { FLAME_ACTION } from '../../../battle/abilities/warMachine'
import { withPistolInHand } from '../../../battle/boarding/pirateCaptain'
import { CAST_ACTION_PREFIX } from '../../../battle/scenes/scenes'
import { BREATH_ACTION } from '../../../battle/turns/enemyAction'
import type { BattleUnit } from '../../../battle/units'
import { rangeTiles } from '../controls/battleTargets'

/** Where a move reaches, and (for one that hits an area) the whole area it hit. No area means just the units it affected flash. */
export interface Reach {
  range: Tile[]
  area?: Tile[]
}

/** The reach of what the enemy did, picked by its action words. Anything else is a normal attack. */
export const reachOf = (battle: Battle, actor: BattleUnit, action: string, affected: Tile[]): Reach => {
  const spell = spellOfAction(action)
  if (spell) return spellReach(battle, actor, spell, affected)
  if (action === BREATH_ACTION) return breathReach(battle.map, actor, affected)
  if (action === 'drains life' && actor.ability?.kind === 'lifeDrain') return ringReach(battle.map, actor.tile, actor.ability.range)
  if (action === 'blows up' && actor.ability?.kind === 'blast') return ringReach(battle.map, actor.tile, actor.ability.radius)
  // Dr Warmachine's flamethrower burns everyone right next to it.
  if (action === FLAME_ACTION) return ringReach(battle.map, actor.tile, 1)
  return { range: attackReach(battle.map, actor, affected) }
}

/** "casts Heal" -> 'heal', found by the spell's name (like sceneEffects.ts does). Undefined for anything that isn't a spell. */
const spellOfAction = (action: string): SpellId | undefined => {
  if (!action.startsWith(CAST_ACTION_PREFIX)) return undefined
  const name = action.slice(CAST_ACTION_PREFIX.length)
  return SPELL_IDS.find((spell) => SPELLS[spell].name === name)
}

/**
 * A spell's range, the same tint the board shows when you pick it yourself (rangeTiles in
 * battleTargets.ts). For one that hits a 3 x 3 square (Fireball), the area is the square it
 * could have been aimed at that covers everyone it hit (the scene doesn't note where it was aimed).
 */
const spellReach = (battle: Battle, actor: BattleUnit, spell: SpellId, affected: Tile[]): Reach => {
  const range = [...rangeTiles(battle, actor, spell)].map(tileOfKey)
  if (SPELLS[spell].targets !== 'area') return { range }
  const covering = aimTiles(battle, actor, spell)
    .map((at) => hitTiles(battle, actor, spell, at))
    .find((square) => coversAll(square, affected))
  return { range, area: covering }
}

/** The dragon's breath: it could breathe on any of its four sides, and the side it did is the square everyone it burned stood in. */
const breathReach = (map: BattleMap, dragon: BattleUnit, affected: Tile[]): Reach => {
  const size = dragon.ability?.kind === 'flameBreath' ? dragon.ability.size : 3
  const squares = BREATH_DIRECTIONS.map((direction) => breathSquare(map, dragon.tile, direction, size))
  return { range: squares.flat(), area: squares.find((square) => coversAll(square, affected)) }
}

/** Something that hits everyone within `furthest` steps (a blast, a life drain, a flamethrower): its reach and area are the same ring. */
const ringReach = (map: BattleMap, center: Tile, furthest: number): Reach => {
  const ring = everyTile(map).filter((tile) => !isWall(map, tile) && distance(center, tile) >= 1 && distance(center, tile) <= furthest)
  return { range: ring, area: ring }
}

/**
 * A normal attack's reach, by the same rules as a real shot (shotTilesFrom in reach.ts). The
 * Pirate Captain also fires its pistol as a normal attack: when someone it hit is out of its
 * sword's reach, the pistol's reach is shown.
 */
const attackReach = (map: BattleMap, actor: BattleUnit, affected: Tile[]): Tile[] => {
  const reach = shotTilesFrom(map, actor, actor.tile)
  if (coversAll(reach, affected)) return reach
  return shotTilesFrom(map, withPistolInHand(actor), actor.tile)
}

/** True if every one of `tiles` is in `area`. */
const coversAll = (area: Tile[], tiles: Tile[]): boolean => {
  return tiles.every((tile) => area.some((each) => sameTile(each, tile)))
}

/** A tile key like "2,5" back to the tile. */
const tileOfKey = (key: string): Tile => {
  const [x, y] = key.split(',').map(Number)
  return { x, y }
}
