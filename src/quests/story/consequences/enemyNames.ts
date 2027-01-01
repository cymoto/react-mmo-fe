/**
 * The message for an enemy kind a story effect names that the game doesn't have, like
 * { "spawn": "bone_hund" }. There are too many enemy kinds to list them all in one line, so it
 * guesses the one meant and says where the list is.
 */
import { ENEMIES } from '../../../config/enemies'
import { didYouMean } from '../../../contentCheck/wordHints'

/** 'has an unknown enemy "bone_hund" (did you mean "bone_hound"?); allowed: any enemy kind in src/config/enemies.ts'. */
export const unknownEnemyProblem = (kind: string): string => {
  return `has an unknown enemy "${kind}"${didYouMean(kind, Object.keys(ENEMIES))}; allowed: any enemy kind in src/config/enemies.ts`
}
