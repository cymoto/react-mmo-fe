/**
 * Who and where the picked adventurer's move can be used on, and the hit
 * forecast under the mouse. These are plain functions of the battle and the
 * current mode (see battleModes.ts), so the board's red, teal and orange
 * highlights can be tested without drawing anything.
 */
import { aimTiles, canCastAt, hitTiles } from '../../../battle/magic/aimedSpells'
import { distance } from '../../../battle/grid'
import { findUnit, livingUnits, type Battle } from '../../../battle/battleState'
import { hitForecast, type HitForecast } from '../../../battle/attacks/forecast'
import { shotTilesFrom } from '../../../battle/attacks/reach'
import { needsAim } from '../../../battle/minigames/aimAttempt'
import { sameTile, tileKey, type Tile } from '../../../battle/grid'
import { canAttack, canCastOnUnit } from '../../../battle/turns/playerTurn'
import { isAimed, SPELLS, type SpellId } from '../../../battle/magic/spells'
import { canAfford } from '../../../battle/party/supplies'
import { isStructure } from '../../../battle/board/structures'
import type { BattleUnit } from '../../../battle/units'
import { aimedSpellOf, aimedTalentOf, hoveredTile, isDashing, isMenuOpen, isSpellMove, isTalentMove, shownItem, shownMove, type Mode, type Move, type TalentMove } from './battleModes'
import { ITEMS } from '../../../config/items'
import { itemRangeColour, itemTag, type ItemId } from '../../../items/items'
import { canShootPistol } from '../../../battle/boarding/captainTurn'
import { withPistolInHand } from '../../../battle/boarding/pirateCaptain'
import { hasFists, hasTwinPistols } from '../../../uniqueHeroes/combat/uniqueHeroUnit'
import { canPunch, punchReachTiles } from '../../../uniqueHeroes/combat/lunge'
import { shotsLeft, withTwinPistolsInHand } from '../../../uniqueHeroes/combat/twinPistols'
import { canDash, dashLandings } from '../../../uniqueHeroes/combat/dash'
import { canUseTalent, talentAimTiles } from '../../../uniqueHeroes/combat/talents/useFaeTalent'
import { fairydustArea } from '../../../uniqueHeroes/combat/talents/fairydust'

/** The hit the mouse is on right now: who would hit whom, and what it would do. */
export interface Forecast {
  attacker: BattleUnit
  target: BattleUnit
  hit: HitForecast
}

/** True if the unit can use this move on the target from where it stands (Revive goes on a fallen ally). */
export const canUse = (battle: Battle, unit: BattleUnit, move: Move, target: BattleUnit): boolean => {
  // Dash and Vairess's aimed talents are aimed at a tile, never at a unit.
  if (move === 'dash' || isTalentMove(move)) return false
  // Vairess's punch reaches as far as her lunge (see uniqueHeroes/combat/lunge.ts).
  if (move === 'attack' && hasFists(unit)) return canPunch(battle, unit, target)
  if (move === 'attack') return canAttack(unit, target, battle.map)
  if (move === 'pistol') return canShootPistol(battle, unit, target)
  return canCastOnUnit(battle, unit, move, target)
}

/** True if the move can be used at all from here: on some unit, or (for an aimed spell) at some tile. */
export const hasAnyUse = (battle: Battle, unit: BattleUnit, move: Move): boolean => {
  // Noelani's Dash: somewhere free to land in a straight line (see uniqueHeroes/combat/dash.ts).
  if (move === 'dash') return canDash(battle, unit)
  // Vairess's Fairydust and Blink: off cooldown, and somewhere to aim (see uniqueHeroes/combat/talents/).
  if (isTalentMove(move)) return canUseTalent(battle, unit, move)
  // Out of arrows, gunpowder, crystals or reverence for this move.
  if (!canAfford(battle, unit, move)) return false
  if (isSpellMove(move) && isAimed(move)) return aimTiles(battle, unit, move).some((tile) => canCastAt(battle, unit, move, tile))
  return battle.units.some((target) => canUse(battle, unit, move, target))
}

/**
 * Ids of who the shown move can be used on: the menu button under the mouse, or the move picked.
 * While acting with no button hovered, it's the enemies a normal attack reaches.
 */
export const targetIds = (battle: Battle, mode: Mode, unit: BattleUnit | undefined): Set<string> => {
  if (!unit || !isMenuOpen(mode)) return new Set()
  // On an Item line ("Potion → Bran"), only the one it would go on lights up.
  const item = shownItem(mode)
  if (item) return new Set([item.target])
  const move = shownMove(mode)
  if (move === 'dash' || isTalentMove(move) || !canAfford(battle, unit, move)) return new Set()
  return new Set(battle.units.filter((target) => canUse(battle, unit, move, target)).map((target) => target.id))
}

/**
 * Every tile the move reaches from where the unit stands (shown tinted while its menu button is
 * hovered or it's picked): a normal attack from its closest to its furthest reach, a spell as far
 * as it goes (your own tile too, for one cast on your side), an aimed spell where it can be aimed,
 * Noelani's Dash where she could land, Vairess's punch wherever her lunge could take it, and her
 * Fairydust and Blink where they can be aimed.
 */
export const rangeTiles = (battle: Battle, unit: BattleUnit, move: Move): Set<string> => {
  if (move === 'dash') return keysOf(dashLandings(battle, unit))
  if (move === 'attack' && hasFists(unit)) return punchReachTiles(battle, unit)
  if (isTalentMove(move)) return keysOf(talentAimTiles(battle, unit, move))
  if (isSpellMove(move) && isAimed(move)) return keysOf(aimTiles(battle, unit, move))
  const [closest, furthest] = reachOf(unit, move)
  return keysOf(tilesBetween(battle, unit.tile, closest, furthest))
}

/** Every tile an item reaches from where the unit stands: its own tile, and out to the item's range (a potion's is 1). */
export const itemRangeTiles = (battle: Battle, unit: BattleUnit, item: ItemId): Set<string> => {
  return keysOf(tilesBetween(battle, unit.tile, 0, ITEMS[item].range))
}

/** The closest and furthest a move reaches: a normal attack's (or the pistol's) reach, or a spell's range (from 0 for one cast on your side). Dash has none (see rangeTiles). */
const reachOf = (unit: BattleUnit, move: Move): [number, number] => {
  if (move === 'attack') return [withTwinPistolsInHand(unit).minAttackRange, withTwinPistolsInHand(unit).attackRange]
  if (move === 'pistol') return [1, sidearmInHand(unit).attackRange]
  if (move === 'dash' || isTalentMove(move)) return [0, 0]
  return [isFriendlyMove(move) ? 0 : 1, SPELLS[move].range]
}

/** The unit holding the gun its Shoot fires: Noelani's twin pistols, or the default captain's pistol (anyone else comes back as they are). */
const sidearmInHand = (unit: BattleUnit): BattleUnit => {
  return hasTwinPistols(unit) ? withTwinPistolsInHand(unit) : withPistolInHand(unit)
}

/**
 * While a ranged adventurer (a bow, musket, mortar, throwing knives or hand crossbow: anything that
 * reaches further than next to them) picks where to walk: every tile they could shoot from the
 * end of the gold arrow (the tile the mouse or keys are on), by the same rules as a real shot
 * (closest and furthest reach, mountains block, lakes don't, a mortar arcs over). Empty at every other step.
 */
export const walkShotTiles = (battle: Battle, mode: Mode, unit: BattleUnit | undefined): Set<string> => {
  if (mode.kind !== 'moving' || !unit || !needsAim(unit) || outOfShots(unit)) return new Set()
  const walkTile = mode.path[mode.path.length - 1]
  // Noelani's tint is her twin pistols' reach, whatever her unit was built with.
  return keysOf(shotTilesFrom(battle.map, withTwinPistolsInHand(unit), walkTile))
}

/** True for Noelani once she has fired both shots this turn: walking on, there's nothing left to shoot with. */
const outOfShots = (unit: BattleUnit): boolean => {
  return hasTwinPistols(unit) && shotsLeft(unit) === 0
}

/** The range tint on the board: which tiles it covers, and whether it's green (a move cast on your own side, or a defensive item). */
export interface ShownRange {
  tiles: Set<string>
  friendly: boolean
}

/**
 * The range tint on the board: the tiles the move under the mouse (or the one picked) reaches,
 * and whether it's cast on allies. On an Item line it's the item's range instead, green for a
 * defensive item and red for an offensive one. Nothing while acting with no button hovered.
 */
export const shownRange = (battle: Battle, mode: Mode, unit: BattleUnit | undefined): ShownRange => {
  const item = shownItem(mode)
  if (unit && item) return { tiles: itemRangeTiles(battle, unit, item.item), friendly: itemRangeColour(itemTag(item.item)) === 'green' }
  if (!unit || !isMenuOpen(mode) || (mode.kind === 'acting' && !mode.preview)) return { tiles: new Set(), friendly: false }
  const move = shownMove(mode)
  return { tiles: rangeTiles(battle, unit, move), friendly: isFriendlyMove(move) }
}

/**
 * True for a spell or miracle cast on your own side (Heal, Barrier, Haste, Revive), Noelani's Dash or Vairess's
 * Blink (guess: their landings show green, not red): its range and targets show green. Fairydust is red (it's on enemies).
 */
export const isFriendlyMove = (move: Move): boolean => {
  if (move === 'dash' || move === 'blink') return true
  if (move === 'fairydust') return false
  return isSpellMove(move) && (SPELLS[move].targets === 'ally' || SPELLS[move].targets === 'fallen')
}

/** Every tile on the map that is at least `closest` and at most `furthest` steps from `from`. */
const tilesBetween = (battle: Battle, from: Tile, closest: number, furthest: number): Tile[] => {
  const tiles: Tile[] = []
  for (let y = 0; y < battle.map.rows; y++) {
    for (let x = 0; x < battle.map.cols; x++) {
      const steps = distance(from, { x, y })
      if (steps >= closest && steps <= furthest) tiles.push({ x, y })
    }
  }
  return tiles
}

/** What aiming a spell like Fireball shows on the board. */
export interface Aiming {
  /** The aimed spell being aimed, or null when not aiming one. */
  aiming: SpellId | null
  /** Tile keys the spell can be aimed at. */
  aimable: Set<string>
  /** Tile keys the spell would hit, aimed at the tile under the mouse. */
  aimHits: Set<string>
  /** The tile under the mouse (while the menu is open). */
  hovered: Tile | undefined
}

/**
 * For an aimed spell (Fireball, Lightning Bolt): the spell being aimed, the tiles it can be aimed at,
 * the tiles it would hit from the tile under the mouse, and that tile. Empty sets when not aiming
 * (or when the party can't pay for the spell).
 */
export const aimingInfo = (battle: Battle, mode: Mode, selected: BattleUnit | undefined): Aiming => {
  const aiming = aimedSpellOf(mode)
  const hovered = hoveredTile(mode)
  if (isDashing(mode) && selected) return dashAiming(battle, selected, hovered)
  const talent = aimedTalentOf(mode)
  if (talent && selected) return talentAiming(battle, selected, talent, hovered)
  const canAim = aiming && selected && canAfford(battle, selected, aiming)
  const aimable = canAim ? keysOf(aimTiles(battle, selected, aiming)) : new Set<string>()
  const aimsHere = canAim && hovered && aimable.has(tileKey(hovered))
  const aimHits = aimsHere ? keysOf(hitTiles(battle, selected, aiming, hovered)) : new Set<string>()
  return { aiming, aimable, aimHits, hovered }
}

/**
 * Picking where Noelani Dashes (see uniqueHeroes/combat/dash.ts): her landing tiles light up
 * orange like an aimed spell's, and the one under the mouse (or keys) is marked as where she'd land.
 * (`aiming` stays null: it's not a spell.)
 */
const dashAiming = (battle: Battle, unit: BattleUnit, hovered: Tile | undefined): Aiming => {
  const aimable = keysOf(dashLandings(battle, unit))
  const aimHits = hovered && aimable.has(tileKey(hovered)) ? new Set([tileKey(hovered)]) : new Set<string>()
  return { aiming: null, aimable, aimHits, hovered }
}

/**
 * Aiming Vairess's Fairydust or Blink (see uniqueHeroes/combat/talents/): where it can go lights up
 * orange, and under the mouse (or keys) is what it would cover: Fairydust's 3x3 square, or the one
 * tile Blink lands on. (`aiming` stays null: it's not a spell.)
 */
const talentAiming = (battle: Battle, unit: BattleUnit, talent: TalentMove, hovered: Tile | undefined): Aiming => {
  const aimable = keysOf(talentAimTiles(battle, unit, talent))
  if (!hovered || !aimable.has(tileKey(hovered))) return { aiming: null, aimable, aimHits: new Set(), hovered }
  const covered = talent === 'fairydust' ? fairydustArea(battle, hovered) : [hovered]
  return { aiming: null, aimable, aimHits: keysOf(covered), hovered }
}

/**
 * The forecast for the enemy under the mouse, if the current move (or a
 * normal attack, while the menu is up) can hit it. Heals and aimed spells
 * get none: a heal isn't a hit, and an aimed spell shows its tiles instead
 * (the caller leaves aimed spells out).
 */
export const forecastAt = (battle: Battle, mode: Mode, unit: BattleUnit | undefined, targets: Set<string>, tile: Tile | undefined): Forecast | null => {
  if (!unit || !tile || !isMenuOpen(mode)) return null
  const target = livingUnits(battle, 'enemy').find((enemy) => sameTile(enemy.tile, tile))
  if (!target || !targets.has(target.id)) return null
  return { attacker: unit, target, hit: forecastFor(battle, unit, shownMove(mode), target) }
}

/** The forecast of one move on the target: the default captain's pistol (or Noelani's twin pistols) is forecast as a normal attack with the gun in hand. */
const forecastFor = (battle: Battle, unit: BattleUnit, move: Move, target: BattleUnit): HitForecast => {
  if (move === 'pistol') return hitForecast(sidearmInHand(unit), 'attack', target, battle.map)
  // Dash never hits anyone; it never gets this far (no unit is its target).
  if (move === 'dash' || isTalentMove(move)) return { dodgePercent: 0, minDamage: 0, maxDamage: 0 }
  return hitForecast(withTwinPistolsInHand(unit), move, target, battle.map)
}

/** The enemy (or the cart, or a gate door) with this id, if it's still standing: what a click can show the info of. */
export const livingEnemy = (battle: Battle, id: string | null): BattleUnit | undefined => {
  const unit = id ? findUnit(battle, id) : undefined
  return unit && (unit.side === 'enemy' || isStructure(unit)) && unit.hp > 0 ? unit : undefined
}

/** Whoever stands on the tile, or else an ally who fell there (only Revive can be used on them). */
export const unitOnTile = (battle: Battle, tile: Tile): BattleUnit | undefined => {
  const standing = livingUnits(battle, 'party').concat(livingUnits(battle, 'enemy')).find((unit) => sameTile(unit.tile, tile))
  return standing ?? battle.units.find((unit) => unit.side === 'party' && unit.hp <= 0 && sameTile(unit.tile, tile))
}

/** The tiles' keys (like "2,5") as a Set, for quick "is this tile in it?" checks. */
export const keysOf = (tiles: Tile[]): Set<string> => {
  return new Set(tiles.map(tileKey))
}
