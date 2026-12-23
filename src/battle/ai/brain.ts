/**
 * An enemy's "brain": its AI tags, plus the mode it was in last turn.
 *
 * The mode is the current state of a small state machine (see stateMachine.ts).
 * It's saved on the unit, so each turn can remember the last one. That
 * matters for a sentry: once it has woken up, it stays awake.
 */
import type { BattleUnit } from '../units'
import type { AiTag } from './tags'

/**
 * What an enemy is doing this turn:
 * - waiting: standing still, not attacking (sentries before they wake up),
 * - attacking: walking to its target and hitting it,
 * - guarding: protecting a vulnerable ally,
 * - holding: a guardian standing in a narrow gap (a chokepoint) so the
 *   adventurers can't get through to its frail allies,
 * - shooting: a ranged enemy shooting from where it stands, or walking only
 *   as far as it needs to get a shot,
 * - kiting: a skirmisher backing away from an adventurer who got too close,
 *   while still shooting,
 * - fleeing: running away from the adventurers,
 * - resting: a badly hurt unit that heals by resting (the chaos siren) that has run far enough
 *   away, standing still to heal (see restHeal.ts).
 * - charging: a charger (Dr Warmachine) rolling right up to the nearest
 *   adventurer, even though its gun could hit them from further away.
 */
export type AiMode = 'waiting' | 'attacking' | 'guarding' | 'holding' | 'shooting' | 'kiting' | 'fleeing' | 'resting' | 'charging'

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

/** True if the unit's AI has this tag, like 'guardian'. A unit with no brain has no tags. */
export function hasTag(unit: BattleUnit, tag: AiTag): boolean {
  return brainOf(unit).tags.includes(tag)
}
