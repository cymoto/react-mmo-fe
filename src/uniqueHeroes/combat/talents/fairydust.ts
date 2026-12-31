/**
 * Fairydust (Vairess's Fae talent, n): she picks a tile within FAIRYDUST_RANGE (4) steps, and every
 * enemy in the FAIRYDUST_AREA x FAIRYDUST_AREA (3x3) square around it is dusted for 3 turns: each of
 * their attacks and spells first rolls an extra 50% to miss (see faeStatuses.ts). It does no damage.
 * It doesn't need a clear line (guess: fairy magic drifts over mountains), and it only dusts enemies.
 *
 * Pure: no React, no timers.
 */
import { FAIRYDUST_AREA, FAIRYDUST_RANGE } from '../../../config/faeTalents'
import { livingUnits, replaceUnit, type Battle } from '../../../battle/battleState'
import { distance, everyTile, isInside, sameTile, type Tile } from '../../../battle/grid'
import type { BattleUnit } from '../../../battle/units'
import { dusted } from './faeStatuses'

/** Every tile she can centre Fairydust on: anywhere on the map within its range of where she stands. */
export const fairydustCenters = (battle: Battle, unit: BattleUnit): Tile[] => {
  return everyTile(battle.map).filter((tile) => distance(unit.tile, tile) <= FAIRYDUST_RANGE)
}

/** The square of tiles Fairydust covers around `center` (cut off where it goes past the map's edge). */
export const fairydustArea = (battle: Battle, center: Tile): Tile[] => {
  const reach = Math.floor(FAIRYDUST_AREA / 2)
  const tiles: Tile[] = []
  for (let dy = -reach; dy <= reach; dy++) {
    for (let dx = -reach; dx <= reach; dx++) tiles.push({ x: center.x + dx, y: center.y + dy })
  }
  return tiles.filter((tile) => isInside(battle.map, tile))
}

/** The enemies standing in Fairydust's square around `center`, in the battle's order. */
export const enemiesInDust = (battle: Battle, center: Tile): BattleUnit[] => {
  const area = fairydustArea(battle, center)
  return livingUnits(battle, 'enemy').filter((enemy) => area.some((tile) => sameTile(tile, enemy.tile)))
}

/** The battle with every enemy in the square around `center` freshly dusted. */
export const dustEnemies = (battle: Battle, center: Tile): Battle => {
  return enemiesInDust(battle, center).reduce((result, enemy) => replaceUnit(result, dusted(enemy)), battle)
}
