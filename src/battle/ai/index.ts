/**
 * The enemy AI, in one place. The battle rules only need decideTurn;
 * the rest is here for screens or data files that want to show or check tags.
 *
 * How the folder is laid out:
 * - here, at the top: the decision itself. decideTurn.ts runs it, brain.ts and
 *   tags.ts say what an enemy is like, stateMachine.ts picks this turn's mode,
 *   and modePlanners.ts and plan.ts turn the mode into a plan (walk here, hit them).
 * - senses/: questions about the board the AI asks along the way: who's on which
 *   side (battleView.ts), can I hit them from here (reach.ts), how many steps away
 *   (pathfinding.ts), where are the narrow gaps (chokepoints.ts).
 * - choices/: picking the best option: who to go after (targeting.ts), where to
 *   walk (movement.ts), where to stand to shoot (shooting.ts, shooterSafety.ts),
 *   who to heal (healing.ts), the dragon's biggest group (biggestGroup.ts), and the
 *   shared tie-breaking tools they all use (ranking.ts).
 */
export { decideTurn, type AiPlan } from './decideTurn'
export { brainOf, startingBrain, type AiBrain, type AiMode } from './brain'
export { AI_TAGS, TAG_DESCRIPTIONS, type AiTag } from './tags'
export { MODE_RULES } from './stateMachine'
export { hasPathToHit, stepsToHit } from './senses/pathfinding'
export { findChokepoints, chokepointToHold, type Chokepoint } from './senses/chokepoints'
