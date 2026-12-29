/**
 * Two questions a ranged enemy asks about a tile before standing on it to
 * shoot (see shooting.ts):
 * - could an adventurer walk up and hit it there next turn? (meleeReach)
 * - is one of its guardians standing between it and the adventurers? (behindGuardianTest)
 *
 * Both are worked out once per turn and give back a quick test, because the
 * shooter asks them about every tile it could walk to.
 */
import { BEHIND_GUARDIAN_MAX_STEPS } from '../../../config/ai'
import { moveTargets, type Battle } from '../../battleState'
import { neighbors, tileKey, type Tile } from '../../grid'
import type { BattleUnit } from '../../units'
import { hasTag } from '../brain'
import { livingAllies, livingPlayers } from '../senses/sides'
import { stepCounter } from '../senses/steps'
import { endOf } from '../movement/walkOptions'

/** Counts steps from one fixed tile to any tile (see stepCounter in ../senses/steps.ts). */
type StepCounter = (to: Tile) => number

/** A guardian, with a step counter from where it stands. */
interface GuardianPost {
  tile: Tile
  steps: StepCounter
}

/**
 * Every tile an adventurer could walk next to on their next turn: their
 * reachable tiles and the tiles beside those. A unit standing there could be
 * hit by a sword next turn. The set holds tile keys (see tileKey in grid.ts).
 */
export const meleeReach = (battle: Battle): Set<string> => {
  const reach = new Set<string>()
  for (const hero of livingPlayers(battle)) {
    for (const tile of tilesHeroCanWalkTo(battle, hero)) {
      reach.add(tileKey(tile))
      for (const next of neighbors(battle.map, tile)) reach.add(tileKey(next))
    }
  }
  return reach
}

/** Every tile this adventurer could stop on next turn. */
const tilesHeroCanWalkTo = (battle: Battle, hero: BattleUnit): Tile[] => {
  return [...moveTargets(battle, hero, hero.moveRange).values()].map(endOf)
}

/**
 * A test for "is this tile behind one of my guardians?": some guardian on
 * the unit's side stands within BEHIND_GUARDIAN_MAX_STEPS of the tile, on a
 * shortest walk from the nearest adventurer to it. So an adventurer coming
 * for the shooter has to get past the guardian first.
 */
export const behindGuardianTest = (battle: Battle, unit: BattleUnit): (tile: Tile) => boolean => {
  const posts = guardianPosts(battle, unit)
  if (posts.length === 0) return () => false
  const fromHeroes = livingPlayers(battle).map((hero) => stepCounter(battle, hero.tile))

  return (tile) => {
    const fromHero = nearestCounter(fromHeroes, tile)
    if (!fromHero || fromHero(tile) === Infinity) return false
    return posts.some((guardian) => shieldsTile(guardian, fromHero, tile))
  }
}

/** The guardians on the unit's side (not itself), each with a step counter from where it stands. */
const guardianPosts = (battle: Battle, unit: BattleUnit): GuardianPost[] => {
  const guardians = livingAllies(battle, unit).filter((ally) => hasTag(ally, 'guardian'))
  return guardians.map((guardian) => ({ tile: guardian.tile, steps: stepCounter(battle, guardian.tile) }))
}

/**
 * True if this guardian shields `tile` from the adventurer whose steps
 * `fromHero` counts: the guardian is close to the tile (but not on it), and
 * walking hero -> guardian -> tile is no longer than hero -> tile, so the
 * guardian stands right on the hero's way in.
 */
const shieldsTile = (guardian: GuardianPost, fromHero: StepCounter, tile: Tile): boolean => {
  const guardianToTile = guardian.steps(tile)
  const isClose = guardianToTile > 0 && guardianToTile <= BEHIND_GUARDIAN_MAX_STEPS
  return isClose && fromHero(guardian.tile) + guardianToTile === fromHero(tile)
}

/** The step counter (one per adventurer) that gives the fewest steps to `tile`. The first one wins a tie. */
const nearestCounter = (counters: StepCounter[], tile: Tile): StepCounter | undefined => {
  return counters.reduce<StepCounter | undefined>((best, counter) => (!best || counter(tile) < best(tile) ? counter : best), undefined)
}
