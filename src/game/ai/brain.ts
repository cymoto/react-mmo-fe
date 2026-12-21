/**
 * An enemy's "brain": its AI tags, plus the mode it was in last turn.
 *
 * The mode is the current state of a small state machine (see stateMachine.ts).
 * It's saved on the unit, so each turn can remember the last one. That
 * matters for a sentry: once it has woken up, it stays awake.
 */
import type { BattleUnit } from '../battle/units'
import type { AiTag } from './tags'

/**
 * What an enemy is doing this turn:
 * - waiting: standing still, not attacking (sentries before they wake up),
 * - attacking: walking to its target and hitting it,
 * - guarding: protecting a vulnerable ally,
 * - kiting: hitting from as far away as it can,
 * - fleeing: running away from the adventurers.
 */
export type AiMode = 'waiting' | 'attacking' | 'guarding' | 'kiting' | 'fleeing'

export interface AiBrain {
  tags: AiTag[]
  mode: AiMode
}

/** A new brain at the start of a battle. Sentries start out waiting; everyone else is ready to attack. */
export function startingBrain(tags: AiTag[]): AiBrain {
  return { tags: [...tags], mode: tags.includes('sentry') ? 'waiting' : 'attacking' }
}

/** The unit's brain, or a plain no-tag brain (which behaves like a brute) if it has none. */
export function brainOf(unit: BattleUnit): AiBrain {
  return unit.ai ?? { tags: [], mode: 'attacking' }
}

export function hasTag(unit: BattleUnit, tag: AiTag): boolean {
  return brainOf(unit).tags.includes(tag)
}
