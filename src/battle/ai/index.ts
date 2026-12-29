/**
 * The enemy AI, in one place. The battle rules only need decideTurn;
 * the rest is here for screens or data files that want to show or check tags.
 *
 * How it works, in one breath: each enemy turn, decideTurn looks at the
 * whole battle (the map and where every unit stands), picks a mode for the
 * enemy (attack, guard, flee...), and turns that mode into a plan: a tile to
 * walk to and who to hit from there. It never changes the battle itself;
 * src/battle/turns/enemyPhase.ts carries the plan out.
 *
 * How the folder is laid out (one job per module):
 * - here, at the top: decideTurn.ts (the one entry point, it runs the steps
 *   below in order), brain.ts and tags.ts (what an enemy is like: its tags and
 *   last turn's mode), and ranking.ts (the shared "which is best?" tie-breakers).
 * - modes/: deciding what to do this turn. stateMachine.ts picks the mode,
 *   modePlanners.ts has one planner per mode, plan.ts is the plan itself and
 *   its builders, classRules.ts adds the healer's and the rifleman's rules,
 *   and breathPlan.ts is the dragon's flame breath plan.
 * - targeting/: who to go after. targeting.ts picks the favorite target,
 *   whoToHit.ts picks who to hit once it has stopped, guardTargets.ts picks
 *   who a guardian protects and blocks, biggestGroup.ts finds the hero
 *   standing in the biggest group.
 * - movement/: where to walk. walkOptions.ts lists the walks it can take this
 *   turn and picks the best one; movement.ts scores them for charging,
 *   kiting, fleeing, guarding and holding a gap.
 * - shooting/: where a ranged enemy stands to shoot (shooting.ts), and how
 *   safe a spot is (shooterSafety.ts).
 * - healing/: who a healer heals and where it stands to do it (healing.ts).
 * - senses/: plain questions about the board that every part asks, with no
 *   decisions in them: who's on which side (sides.ts), how many steps apart
 *   around the walls (steps.ts), can I hit them from here (reach.ts), how many
 *   steps until I can hit them, around walls and units (pathfinding.ts), and
 *   where the narrow gaps are (chokepoints.ts).
 *
 * The arrows only go one way: modes/ uses targeting/, movement/, shooting/
 * and healing/, and they all use senses/; senses/ never asks the others.
 */
export { decideTurn, type AiPlan } from './decideTurn'
export { brainOf, startingBrain, type AiBrain, type AiMode } from './brain'
export { AI_TAGS, TAG_DESCRIPTIONS, type AiTag } from './tags'
export { MODE_RULES } from './modes/stateMachine'
export { hasPathToHit, stepsToHit } from './senses/pathfinding'
export { findChokepoints, chokepointToHold, type Chokepoint } from './senses/chokepoints'
