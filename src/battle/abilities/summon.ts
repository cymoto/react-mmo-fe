/**
 * Raising the dead: the Lich of Ehramast's summon (its 'summon' ability, see
 * abilities.ts; the numbers are in src/config/lich.ts).
 *
 * On each of its turns, after it has walked, the lich raises thralls (weak,
 * shambling corpses) out of the ground around it:
 * - first on the open tiles right next to it, then on tiles further out, up to
 *   its reach (2 steps). An open tile is on the map, not a mountain, lake, ice
 *   or wall, and has nobody standing on it. With no open tile that close, none rise.
 * - only while fewer than the cap (6) of them are standing, so the board can't
 *   fill up. Fallen thralls don't count, so killing them makes room for more.
 *
 * Each new thrall is marked with the walk and scene written down so far (`appearsAfter`,
 * see enemyWalks.ts), so the board only shows it once the lich's walk has played.
 *
 * The new thralls aren't in this enemy turn's queue (it was made before they
 * rose, see enemiesAct in enemyPhase.ts), so they first act on the next enemy turn.
 *
 * Which tiles they rise on doesn't need dice: the nearest open tiles, top row
 * first. Pure: no React, no timers.
 */
import { addLog, findUnit, livingUnits, unitAt, type Battle } from '../battleState'
import { distance, everyTile, isBlocked, type Tile } from '../grid'
import type { SummonAbility } from './abilities'
import { isEnemyKind } from '../enemies/enemies'
import { enemyUnit } from '../enemies/enemyUnits'
import { isAlive, type BattleUnit } from '../units'
import { playMarkNow } from '../scenes/enemyWalks'

/** The summoner's ability if it has the summon one and raises a real enemy kind, else null (saves are plain data, so it checks). */
const summonAbilityOf = (unit: BattleUnit): SummonAbility | null => {
  const ability = unit.ability
  return ability?.kind === 'summon' && isEnemyKind(ability.summons) ? ability : null
}

/**
 * The tiles a thrall could rise on around the summoner: every open tile within its
 * reach, nearest first (on a tie, top row first, then left to right). Empty for anyone without the summon.
 */
export const summonTiles = (battle: Battle, summoner: BattleUnit): Tile[] => {
  const ability = summonAbilityOf(summoner)
  if (!ability) return []
  const inReach = everyTile(battle.map).filter((tile) => isWithinReach(summoner.tile, tile, ability.reach))
  const open = inReach.filter((tile) => isOpen(battle, tile))
  // sort() keeps the map's own order (top row first) for tiles the same distance away.
  return open.sort((a, b) => distance(summoner.tile, a) - distance(summoner.tile, b))
}

/** True for a tile 1 to `reach` steps from the summoner (never its own tile). */
const isWithinReach = (from: Tile, tile: Tile, reach: number): boolean => {
  const steps = distance(from, tile)
  return steps >= 1 && steps <= reach
}

/** True if a thrall could stand here: no mountain, lake, ice or wall, and nobody (or nothing) standing on it. */
const isOpen = (battle: Battle, tile: Tile): boolean => {
  return !isBlocked(battle.map, tile) && !unitAt(battle, tile)
}

/**
 * The summoner raises its thralls for this turn: as many as its ability says, but
 * no more than the cap leaves room for and the open tiles around it allow.
 * Gives the battle back unchanged when none rise (or it can't summon, or it has fallen).
 */
export const raiseThralls = (battle: Battle, summonerId: string): Battle => {
  const summoner = findUnit(battle, summonerId)!
  const ability = summonAbilityOf(summoner)
  if (!ability || !isAlive(summoner)) return battle
  const tiles = summonTiles(battle, summoner).slice(0, howManyToRaise(battle, summoner, ability))
  if (tiles.length === 0) return battle
  const risen = tiles.map((tile, index) => risenUnit(battle, ability, tile, index))
  return addLog({ ...battle, units: [...battle.units, ...risen] }, raiseLine(summoner, ability, risen.length))
}

/** How many it may raise this turn: its number per turn, or fewer if the cap on standing thralls is near. */
const howManyToRaise = (battle: Battle, summoner: BattleUnit, ability: SummonAbility): number => {
  const standing = livingUnits(battle, summoner.side).filter((unit) => unit.kind === ability.summons).length
  return Math.max(0, Math.min(ability.perTurn, ability.maxLiving - standing))
}

/**
 * One new thrall on its tile, at the ability's challenge rating, with an id no other unit has,
 * marked to show on the board only once what has happened so far (the lich's walk) has played.
 */
const risenUnit = (battle: Battle, ability: SummonAbility, tile: Tile, index: number): BattleUnit => {
  const thrall = enemyUnit(ability.summons, risenId(battle, ability.summons, index), tile, ability.challengeRating)
  return { ...thrall, appearsAfter: playMarkNow(battle) }
}

/**
 * An id for the next risen unit, like "thrall-risen-3": one more than the number raised so far
 * (fallen ones stay in the battle, so the count only grows and ids never repeat).
 */
const risenId = (battle: Battle, kind: string, index: number): string => {
  const prefix = `${kind}-risen-`
  const raisedSoFar = battle.units.filter((unit) => unit.id.startsWith(prefix)).length
  return `${prefix}${raisedSoFar + index + 1}`
}

/** "Lich of Ehramast raises 2 thralls from the ground!" (or "a thrall" for one). */
const raiseLine = (summoner: BattleUnit, ability: SummonAbility, count: number): string => {
  const what = count === 1 ? `a ${ability.summons}` : `${count} ${ability.summons}s`
  return `${summoner.name} raises ${what} from the ground!`
}
