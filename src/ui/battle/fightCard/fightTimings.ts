/**
 * How long the fight cards' moves take, in milliseconds at normal speed. The
 * tunable numbers (JUMP_AT_MS, SCENE_MS) are in src/config/battleTimings.ts;
 * this works out the rest from them. The fight speed setting (useFightTime in
 * settings.tsx) stretches or shrinks them all the same way.
 */
import { JUMP_AT_MS } from '../../../config/battleTimings'

/** How long the attacker's whole jump takes: twice JUMP_AT_MS (up, then back down). */
export const JUMP_MS = 2 * JUMP_AT_MS
