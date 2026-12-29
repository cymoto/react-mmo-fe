/**
 * Levels: adventurers earn experience (from quests, in a later phase) and level up.
 * Each level up gives 4 skill points, and every 4th level also gives 1 attribute point.
 */
import type { Adventurer } from './adventurers'
import { SKILL_POINTS_PER_LEVEL, ATTRIBUTE_POINT_EVERY, EXPERIENCE_PER_LEVEL } from '../config/adventurers'

// These numbers live in the config files (src/config/), so they're easy to change.
export { SKILL_POINTS_PER_LEVEL, ATTRIBUTE_POINT_EVERY }

/** Experience needed to go from this level to the next: 100 times the level. */
export const experienceForNextLevel = (level: number): number => {
  return EXPERIENCE_PER_LEVEL * level
}

/** The adventurer after gaining this much experience, levelling up as many times as it pays for. */
export const addExperience = (adventurer: Adventurer, amount: number): Adventurer => {
  let result = { ...adventurer, experience: adventurer.experience + amount }
  // A big reward can pay for several levels at once, so keep levelling while there's enough.
  while (result.experience >= experienceForNextLevel(result.level)) {
    result = levelUp(result)
  }
  return result
}

/** Spends one level's worth of experience and hands out that level's points. */
const levelUp = (adventurer: Adventurer): Adventurer => {
  const newLevel = adventurer.level + 1
  return {
    ...adventurer,
    level: newLevel,
    experience: adventurer.experience - experienceForNextLevel(adventurer.level),
    skillPoints: adventurer.skillPoints + SKILL_POINTS_PER_LEVEL,
    attributePoints: adventurer.attributePoints + attributePointsForReaching(newLevel),
  }
}

/** Attribute points for reaching this level: 1 on every 4th level (4, 8, 12...), otherwise 0. */
const attributePointsForReaching = (level: number): number => {
  return level % ATTRIBUTE_POINT_EVERY === 0 ? 1 : 0
}
