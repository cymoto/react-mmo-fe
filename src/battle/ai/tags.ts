/**
 * AI tags: short labels that say how an enemy behaves in a grid battle.
 *
 * An enemy can have several tags, like ['skirmisher', 'vulnerable', 'coward']
 * for a frail spellcaster. Tags are plain text, so they save with the game.
 * Enemies don't list their tags by hand: each picks an AI archetype (see
 * src/config/aiArchetypes.ts), which brings its tags, plus maybe a few extras
 * like 'coward'. The rest of this folder reads the tags:
 * - modes/stateMachine.ts turns tags into a "mode" for this turn (attack, guard, flee...),
 * - targeting/targeting.ts uses tags to pick which adventurer to go after.
 *
 * "Adventurers" here are the human players' units (side 'party'). In
 * multiplayer later, every party unit belongs to some player.
 */

// The sentry's wake-up distance lives in the config (src/config/ai.ts), so its description says the real number.
import { SENTRY_WAKE_STEPS } from '../../config/ai'

export const AI_TAGS = [
  'brute',
  'assassin',
  'mage_hunter',
  'guardian',
  'vulnerable',
  'skirmisher',
  'coward',
  'sentry',
  'hunter',
  'charger',
  'crowd_hunter',
] as const

/** One of the tags above. `typeof AI_TAGS[number]` means "any item of that list", so the type stays in step with it. */
export type AiTag = (typeof AI_TAGS)[number]

/** What each tag does, in plain words. Handy for tooltips and for anyone reading the code. */
export const TAG_DESCRIPTIONS: Record<AiTag, string> = {
  brute: 'Charges the nearest adventurer. This is also what an enemy with no tags does.',
  assassin: 'Goes after the adventurer with the least HP left, even if someone else is closer.',
  mage_hunter: 'Goes after the strongest spellcaster or healer.',
  guardian: 'Holds a narrow gap between the adventurers and its frail or ranged allies. With no gap to hold, it stands between them and the adventurer closing in.',
  vulnerable: 'Frail and important. Guardians on its side protect it.',
  skirmisher: 'Backs away to the edge of its range when an adventurer gets right next to it, so melee fighters struggle to pin it down.',
  coward: 'Runs away once it is down to a third of its HP.',
  sentry: `Waits in place until an adventurer comes within ${SENTRY_WAKE_STEPS} steps or it gets hurt. After that it fights.`,
  hunter: 'Rides down the adventurer who is easiest to kill: the least HP left and the least Toughness and armor.',
  charger: 'Always charges right up to the nearest adventurer, even with a gun that could shoot from far away.',
  crowd_hunter: 'Goes after the adventurer standing with the most others around them, to catch the biggest group.',
}

