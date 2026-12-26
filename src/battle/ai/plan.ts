/**
 * An enemy's plan for one turn (where it walks, who it hits), and the small
 * helpers every mode's planner uses to build one (see modePlanners.ts).
 */
import type { Battle } from '../battleState'
import type { BreathDirection } from '../abilities/flameBreath'
import type { Tile } from '../grid'
import type { SpellId } from '../magic/spells'
import type { BattleUnit } from '../units'
import { livingPlayers } from './senses/battleView'
import type { AiMode } from './brain'
import { canHitFrom } from './senses/reach'

export interface AiPlan {
  /** The mode the enemy acted in. The battle saves it on the enemy for next turn. */
  mode: AiMode
  /** Where it stops. Its own tile if it stays put. */
  moveTo: Tile
  /** Who it hits (or casts on) after walking, or null for nobody. */
  targetId: string | null
  /** The spell it casts on the target instead of hitting, like a priest's Heal. Left out for a normal hit. */
  spell?: SpellId
  /** A dragon breathing fire after walking, and which way (see flameBreath.ts and biggestGroup.ts). Left out for everyone else. */
  breath?: BreathDirection
}

/** A plan to stand still and hit nobody. */
export function stayPut(unit: BattleUnit, mode: AiMode): AiPlan {
  return { mode, moveTo: unit.tile, targetId: null }
}

/**
 * After walking to `tile`: hit the favorite target if it's in reach,
 * otherwise the weakest adventurer in reach, otherwise nobody.
 */
export function walkThenHit(battle: Battle, unit: BattleUnit, mode: AiMode, tile: Tile, favorite: BattleUnit | undefined): AiPlan {
  const victim = favorite && canHitFrom(battle.map, tile, unit, favorite) ? favorite : weakestInReach(battle, unit, tile)
  return { mode, moveTo: tile, targetId: victim?.id ?? null }
}

/** The same plan without the hit at the end. */
export function holdFire(plan: AiPlan): AiPlan {
  return { ...plan, targetId: null }
}

/** The adventurer with the least HP that the unit could hit from `tile` (the first listed on a tie), if any. */
function weakestInReach(battle: Battle, unit: BattleUnit, tile: Tile): BattleUnit | undefined {
  const inReach = livingPlayers(battle).filter((player) => canHitFrom(battle.map, tile, unit, player))
  return inReach.sort((a, b) => a.hp - b.hp)[0]
}
