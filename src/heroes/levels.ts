/**
 * Levels: adventurers earn experience (from quests, in a later phase) and level up.
 * Each level up gives 4 skill points, and every 4th level also gives 1 attribute point.
 */
import type { Adventurer } from './adventurers'
import { SKILL_POINTS_PER_LEVEL, ATTRIBUTE_POINT_EVERY, EXPERIENCE_PER_LEVEL } from '../config/adventurers'

// These numbers live in the config files (src/config/), so they're easy to change.
export { SKILL_POINTS_PER_LEVEL, ATTRIBUTE_POINT_EVERY }

/** Experience needed to go from this level to the next: 100 times the level. */
export function experienceForNextLevel(level: number): number {
  return EXPERIENCE_PER_LEVEL * level
}

/** The adventurer after gaining this much experience, levelling up as many times as it pays for. */
export function addExperience(adventurer: Adventurer, amount: number): Adventurer {
  let result = { ...adventurer, experience: adventurer.experience + amount }
  while (result.experience >= experienceForNextLevel(result.level)) {
    result = levelUp(result)
  }
  return result
}

/** Spends one level's worth of experience and hands out that level's points. */
function levelUp(adventurer: Adventurer): Adventurer {
  const newLevel = adventurer.level + 1
  const getsAttributePoint = newLevel % ATTRIBUTE_POINT_EVERY === 0
  return {
    ...adventurer,
    level: newLevel,
    experience: adventurer.experience - experienceForNextLevel(adventurer.level),
    skillPoints: adventurer.skillPoints + SKILL_POINTS_PER_LEVEL,
    attributePoints: adventurer.attributePoints + (getsAttributePoint ? 1 : 0),
  }
}
