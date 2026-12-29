/**
 * An enemy's plan for one turn (where it walks, who it hits), and the small
 * helpers every mode's planner uses to build one (see modePlanners.ts).
 * A plan only records the choice; the battle carries it out (see
 * src/battle/turns/enemyAction.ts).
 */
import type { Battle } from '../../battleState'
import type { BreathDirection } from '../../abilities/flameBreath'
import type { Tile } from '../../grid'
import type { SpellId } from '../../magic/spells'
import type { BattleUnit } from '../../units'
import type { AiMode } from '../brain'
import { whoToHitFrom } from '../targeting/whoToHit'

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
export const stayPut = (unit: BattleUnit, mode: AiMode): AiPlan => {
  return { mode, moveTo: unit.tile, targetId: null }
}

/**
 * Walk to `tile`, then hit someone from there: the favorite target if it's
 * in reach, otherwise the weakest adventurer in reach, otherwise nobody
 * (see whoToHit.ts).
 */
export const walkThenHit = (battle: Battle, unit: BattleUnit, mode: AiMode, tile: Tile, favorite: BattleUnit | undefined): AiPlan => {
  const victim = whoToHitFrom(battle, unit, tile, favorite)
  return { mode, moveTo: tile, targetId: victim?.id ?? null }
}

/** The same plan without the hit at the end. */
export const holdFire = (plan: AiPlan): AiPlan => {
  return { ...plan, targetId: null }
}
