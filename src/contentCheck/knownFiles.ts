/**
 * What the content files may name that lives outside them: the pictures under public/, the
 * villains with a stat block, the unique heroes and the enemy kinds. The content checks are
 * plain functions that are handed these (so they never touch the disk themselves); this is the
 * one place that looks at the real folders, for the content report (contentReport.ts) and the tests.
 */
import { BOSSES } from '../config/bosses'
import { isEnemyKind } from '../config/enemies'
import { UNIQUE_HERO_IDS } from '../config/uniqueHeroes'
import type { StoryKnownNames } from '../quests/story/storyCheck'
import type { KnownNames } from '../uniqueHeroes/quests/questCheck'

/**
 * Every picture under public/ as a site path, like "/art/events/wolves.png".
 * import.meta.glob is a Vite feature that lists the files matching a pattern when the code is
 * built. Only the names are used: nothing is loaded.
 */
export const PUBLIC_PICTURES: ReadonlySet<string> = new Set(
  Object.keys(import.meta.glob('../../public/**/*.{png,svg,jpg,jpeg,gif,webp}')).map((path) => path.replace('../../public', '')),
)

/** True when a site path (like "/art/book/castle.png") has a picture in public/. */
export const hasPublicPicture = (path: string): boolean => PUBLIC_PICTURES.has(path)

/** True for an event picture's name, like "wolves" for public/art/events/wolves.png. */
export const hasEventImage = (name: string): boolean => hasPublicPicture(`/art/events/${name}.png`)

/** What the story files (src/quests/story/data/) may name: the event pictures and the villains with a stat block in BOSSES. */
export const STORY_KNOWN_NAMES: StoryKnownNames = {
  hasEventImage,
  bossesWithStats: Object.keys(BOSSES),
}

/** What a unique hero's quest file may name: the unique heroes, the enemy kinds, event pictures and files under public/. */
export const UNIQUE_QUEST_KNOWN_NAMES: KnownNames = {
  heroIds: UNIQUE_HERO_IDS,
  isEnemyKind,
  hasEventImage,
  hasPublicFile: hasPublicPicture,
}
