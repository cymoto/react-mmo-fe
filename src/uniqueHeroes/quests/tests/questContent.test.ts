/**
 * Checks every real quest file in data/, so a typo in the story shows up here, by `npm test`,
 * instead of in the game. First each file's shape (questFiles.ts, against data/quest.schema.json):
 *   Quest file "noelani-1.json", at scenes.inn.lines[2]: it needs "speaker".
 * then the story itself (the data check, questCheck.ts), one line naming the quest and the scene:
 *   Quest "noelani-1", scene "climb": it leads to "fihgt", which isn’t one of the quest’s scenes.
 *
 * The test lists the real files for what may be named: event pictures in public/art/events/,
 * and pictures under public/ (a cast member's portrait).
 */
import { describe, expect, it } from 'vitest'
import { UNIQUE_HERO_IDS } from '../../../config/uniqueHeroes'
import { isEnemyKind } from '../../../config/enemies'
import { bookProblems, type KnownNames } from '../questCheck'
import { QUEST_FILE_PROBLEMS, UNIQUE_QUESTS } from '../questBook'

/**
 * Every picture under public/ as a site path, like "/art/events/rockslide.png".
 * import.meta.glob is a Vite feature that lists files matching a pattern; only the names are used.
 */
const PICTURES = new Set(Object.keys(import.meta.glob('../../../../public/**/*.{png,svg}')).map((path) => path.replace('../../../../public', '')))

const KNOWN: KnownNames = {
  heroIds: UNIQUE_HERO_IDS,
  isEnemyKind,
  hasEventImage: (name) => PICTURES.has(`/art/events/${name}.png`),
  hasPublicFile: (path) => PICTURES.has(path),
}

describe('every unique hero’s quest data', () => {
  it('has every file in the right shape (each line below names the file and the place in it to fix)', () => {
    expect(QUEST_FILE_PROBLEMS).toEqual([])
  })

  it('has no mistakes (each line below names the quest and scene to fix)', () => {
    // toEqual([]) prints every problem's message if there are any.
    expect(bookProblems(UNIQUE_QUESTS, KNOWN)).toEqual([])
  })

  it('has at least one quest file', () => {
    expect(Object.keys(UNIQUE_QUESTS).length).toBeGreaterThan(0)
  })
})
