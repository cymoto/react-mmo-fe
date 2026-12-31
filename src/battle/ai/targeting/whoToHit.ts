/**
 * "Who do I hit from here?": once an enemy has picked where to stop, this
 * picks who it hits from that tile. Its favorite target (see targeting.ts)
 * if that one is in reach, otherwise the weakest adventurer in reach.
 */
import type { Battle } from '../../battleState'
import type { Tile } from '../../grid'
import type { BattleUnit } from '../../units'
import { livingPlayers } from '../senses/sides'
import { canHitFrom } from '../senses/reach'
import { hitTakerOf } from '../../../uniqueHeroes/combat/guardLinks'

/** Who the unit hits from `tile`: the favorite if in reach, else the weakest in reach, else nobody (undefined). */
export const whoToHitFrom = (battle: Battle, unit: BattleUnit, tile: Tile, favorite: BattleUnit | undefined): BattleUnit | undefined => {
  if (favorite && canHitFrom(battle.map, tile, unit, favorite)) return favorite
  return weakestInReach(battle, unit, tile)
}

/**
 * The adventurer with the least HP that the unit could hit from `tile` (the first listed on a tie), if any.
 * One Penelope guards counts with her HP, since she'd take the hit (see uniqueHeroes/combat/guardLinks.ts).
 */
const weakestInReach = (battle: Battle, unit: BattleUnit, tile: Tile): BattleUnit | undefined => {
  const inReach = livingPlayers(battle).filter((player) => canHitFrom(battle.map, tile, unit, player))
  const hpOfTaker = (player: BattleUnit) => hitTakerOf(battle, player).hp
  return inReach.sort((a, b) => hpOfTaker(a) - hpOfTaker(b))[0]
}
