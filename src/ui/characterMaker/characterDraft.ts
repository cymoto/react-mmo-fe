/**
 * The character maker's answers while you fill it in (a "draft"), and small
 * functions to change them. It's only screen state: nothing reaches the game
 * until Start sends the createCharacter action, and the rules check it all again
 * (see heroes/playerCharacter.ts). These functions keep the buttons honest:
 * + only while points are left, − only above the starting value.
 */
import { PLAYER_STAT_START } from '../../config/playerCharacter'
import { hairStylesFor, type HeroGender } from '../../config/heroLooks'
import { DEFAULT_HERO_LOOK, type HeroLook } from '../../heroes/heroLook'
import { pointsLeft, startingCharacterStats } from '../../heroes/playerCharacter'
import type { StatName, Stats } from '../../heroes/stats'

/** Everything the character maker asks for. */
export interface CharacterDraft {
  name: string
  look: HeroLook
  stats: Stats
}

/** A blank draft: no name, the default look, every stat at the start. */
export const newDraft = (): CharacterDraft => {
  return { name: '', look: DEFAULT_HERO_LOOK, stats: startingCharacterStats() }
}

/** True while there are points left to spend, so any stat can go up. */
export const canRaise = (stats: Stats): boolean => {
  return pointsLeft(stats) > 0
}

/** True when this stat is above where it started, so it can come down. */
export const canLower = (stats: Stats, stat: StatName): boolean => {
  return stats[stat] > PLAYER_STAT_START
}

/** The stats with one point more in this stat, or the same stats when no points are left. */
export const raised = (stats: Stats, stat: StatName): Stats => {
  return canRaise(stats) ? { ...stats, [stat]: stats[stat] + 1 } : stats
}

/** The stats with one point less in this stat, or the same stats when it's at the start. */
export const lowered = (stats: Stats, stat: StatName): Stats => {
  return canLower(stats, stat) ? { ...stats, [stat]: stats[stat] - 1 } : stats
}

/**
 * The look as the other gender. Each gender has its own hair styles, so if the
 * current style isn't one of theirs, it becomes their first style. Skin and hair color stay.
 */
export const withGender = (look: HeroLook, gender: HeroGender): HeroLook => {
  const styles = hairStylesFor(gender)
  return { ...look, gender, hair: styles.includes(look.hair) ? look.hair : styles[0] }
}

/** Start can be pressed once there's a name and every point is spent. */
export const isReadyToStart = (draft: CharacterDraft): boolean => {
  return draft.name.trim().length > 0 && pointsLeft(draft.stats) === 0
}
