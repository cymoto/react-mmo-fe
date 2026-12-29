/**
 * An enemy's "brain": its AI archetype and tags, plus the mode it was in last turn.
 *
 * The mode is the current state of a small state machine (see modes/stateMachine.ts).
 * It's saved on the unit, so each turn can remember the last one. That
 * matters for a sentry: once it has woken up, it stays awake.
 */
import { archetypeName, isArchetypeId, type AiArchetypeId } from '../../config/aiArchetypes'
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
  /**
   * The archetype it was built from (see src/config/aiArchetypes.ts), like 'raider'. Only shown to the
   * player: the AI itself reads the tags. Enemies saved before archetypes have none, and act the same.
   */
  archetype?: AiArchetypeId
  /** Every tag it has: its archetype's, then any extras like 'coward'. */
  tags: AiTag[]
  mode: AiMode
}

/** A new brain at the start of a battle. Sentries start out waiting; everyone else is ready to attack. */
export const startingBrain = (tags: AiTag[], archetype?: AiArchetypeId): AiBrain => {
  const mode = tags.includes('sentry') ? 'waiting' : 'attacking'
  return archetype ? { archetype, tags: [...tags], mode } : { tags: [...tags], mode }
}

/** The unit's brain, or a plain no-tag brain (which behaves like a brute) if it has none. */
export const brainOf = (unit: BattleUnit): AiBrain => {
  return unit.ai ?? { tags: [], mode: 'attacking' }
}

/** True if the unit's AI has this tag, like 'guardian'. A unit with no brain has no tags. */
export const hasTag = (unit: BattleUnit, tag: AiTag): boolean => {
  return brainOf(unit).tags.includes(tag)
}

/** For the unit popup: a "Behaves" line naming its archetype, or nothing for a unit with none. */
export const behaviourLines = (unit: BattleUnit): { label: string; value: string }[] => {
  const archetype = unit.ai?.archetype
  return archetype && isArchetypeId(archetype) ? [{ label: 'Behaves', value: archetypeName(archetype) }] : []
}
