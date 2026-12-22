/**
 * The enemy AI, in one place. The battle rules only need decideTurn;
 * the rest is here for screens or data files that want to show or check tags.
 */
export { decideTurn, type AiPlan } from './decideTurn'
export { brainOf, startingBrain, type AiBrain, type AiMode } from './brain'
export { AI_TAGS, TAG_DESCRIPTIONS, type AiTag } from './tags'
export { MODE_RULES } from './stateMachine'
export { hasPathToHit, stepsToHit } from './pathfinding'
export { findChokepoints, chokepointToHold, type Chokepoint } from './chokepoints'
