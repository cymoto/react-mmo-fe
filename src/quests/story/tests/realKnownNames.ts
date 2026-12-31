/**
 * What the real story may name outside its own files: the event pictures in public/art/events/
 * and the villains with a stat block in BOSSES. The story data tests hand this to the
 * library check (storyCheck.ts). Only test files use this.
 */
import { BOSSES } from '../../../config/bosses'
import type { StoryKnownNames } from '../storyCheck'

/**
 * Every event picture in public/art/events/, by name ("wolves" for wolves.png).
 * import.meta.glob is a Vite feature that lists files matching a pattern; only the names are used.
 */
export const EVENT_PICTURES = new Set(Object.keys(import.meta.glob('../../../../public/art/events/*.png')).map((path) => path.replace(/^.*\/(.+)\.png$/, '$1')))

/** The real pictures and boss stat blocks. */
export const REAL_KNOWN_NAMES: StoryKnownNames = {
  hasEventImage: (name) => EVENT_PICTURES.has(name),
  bossesWithStats: Object.keys(BOSSES),
}
