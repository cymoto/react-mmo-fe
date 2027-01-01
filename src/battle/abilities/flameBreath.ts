/**
 * Flame breath: the dragon boss's big attack (Naeruhn's, see src/config/dragon.ts).
 *
 * The dragon breathes to one side of it (up, right, down or left). The fire
 * fills a square of tiles (3 x 3) that starts on the tiles right next to the
 * dragon and is centred on its row (or column):
 *
 *     . . . . .          D = the dragon, breathing right
 *     . . F F F          F = the tiles the fire fills
 *     . D F F F
 *     . . F F F
 *
 * Every standing hero (or troop) in the square is burned. Fire is magic
 * damage, so each hero's resistance cuts it and nobody can dodge it; a
 * Barrier still takes some off. The dragon's own side is never burned.
 *
 * Which side it breathes to, and where it walks first, is the AI's choice
 * (see src/battle/ai/modes/breathPlan.ts).
 */
import { blockDamage } from '../statusEffects/barrier'
import type { SeededDice } from '../../core/random'
import { withFallen } from './abilities'
import { addLog, findUnit, livingFighters, replaceUnit, type Battle } from '../battleState'
import { magicDamage, rollDamage, shieldHalved } from '../attacks/combat'
import { isInside, tileKey, type BattleMap, type Tile } from '../grid'
import { withDamageTaken } from '../hitPoints'
import { lineForHit } from '../../uniqueHeroes/combat/talents/faeStatuses'
import { hitTakerOf, takesTheHitLine } from '../../uniqueHeroes/combat/guardLinks'
import type { BattleUnit } from '../units'

/** The four ways the dragon can face to breathe. */
export type BreathDirection = 'up' | 'right' | 'down' | 'left'

/** Every direction, in the order the AI tries them (it keeps the first on a tie). */
export const BREATH_DIRECTIONS: readonly BreathDirection[] = ['up', 'right', 'down', 'left']

/** One step in each direction: x grows to the right, y grows downward. */
const STEP: Record<BreathDirection, Tile> = {
  up: { x: 0, y: -1 },
  right: { x: 1, y: 0 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
}

/**
 * The tiles a breath from `from` toward `direction` fills: a `size` x `size`
 * square whose near edge touches the dragon, centred on the dragon's row or
 * column. Tiles off the map are left out.
 */
export const breathSquare = (map: BattleMap, from: Tile, direction: BreathDirection, size: number): Tile[] => {
  const forward = STEP[direction]
  // "Sideways" is forward turned a quarter: across the dragon's row when it breathes up or down.
  const sideways = { x: forward.y, y: forward.x }
  const half = Math.floor(size / 2)
  const tiles: Tile[] = []
  for (let ahead = 1; ahead <= size; ahead++) {
    for (let across = -half; across <= size - 1 - half; across++) {
      tiles.push({ x: from.x + forward.x * ahead + sideways.x * across, y: from.y + forward.y * ahead + sideways.y * across })
    }
  }
  return tiles.filter((tile) => isInside(map, tile))
}

/** The heroes (or troops) standing in the breath's square if `dragon` breathed from `from` toward `direction`. */
export const breathTargets = (battle: Battle, dragon: BattleUnit, from: Tile, direction: BreathDirection): BattleUnit[] => {
  if (dragon.ability?.kind !== 'flameBreath') return []
  const burning = new Set(breathSquare(battle.map, from, direction, dragon.ability.size).map(tileKey))
  return livingFighters(battle).filter((hero) => hero.side !== dragon.side && burning.has(tileKey(hero.tile)))
}

/**
 * The dragon breathes fire from where it stands toward `direction`: each hero
 * in the square takes their own rolled fire damage (halved for the party while
 * they're shielded), then the log says who fell and whether the battle is over (withFallen in abilities.ts).
 */
export const breatheFire = (battle: Battle, dragonId: string, direction: BreathDirection, dice: SeededDice, halved: boolean): Battle => {
  const dragon = findUnit(battle, dragonId)!
  if (dragon.ability?.kind !== 'flameBreath') return battle
  let result = addLog(battle, `${dragon.name} breathes fire!`)
  for (const hero of breathTargets(battle, dragon, dragon.tile, direction)) result = burnHero(result, dragon, hero, dice, halved)
  return withFallen(battle, result)
}

/** One hero caught in the breath loses their share of the fire, and the log says how much. (Who fell is said once, after everyone burned.) */
const burnHero = (battle: Battle, dragon: BattleUnit, meant: BattleUnit, dice: SeededDice, halved: boolean): Battle => {
  // Penelope takes the fire meant for the ally she guards, on top of her own (see uniqueHeroes/combat/guardLinks.ts).
  const hero = hitTakerOf(battle, meant)
  const noted = hero.id === meant.id ? battle : addLog(battle, takesTheHitLine(hero, meant))
  const damage = fireDamage(dragon, hero, dice, halved)
  return addLog(replaceUnit(noted, withDamageTaken(hero, damage)), lineForHit(hero, damage, `The flames burn ${hero.name} for ${damage}.`))
}

/** One hero's share of the fire: the dragon's magic hit, rolled, halved while shielded, then less any Barrier. */
const fireDamage = (dragon: BattleUnit, hero: BattleUnit, dice: SeededDice, halved: boolean): number => {
  const rolled = rollDamage(magicDamage(dragon, hero), dragon, dice)
  return blockDamage(hero, shieldHalved(rolled, halved))
}
