/**
 * The content report: every content check in the game, run over the real files, in one list.
 * Content is everything a writer adds without code: quest events and locations, the quest
 * kinds, the unique heroes' quests and dialogue, and the new game book's pages. Each area says
 * which README tells how to add to it.
 *
 * `npm run check-content` prints this report (scripts/check-content.mjs), and `npm test` fails
 * while any area has a mistake (tests/contentReport.test.ts). Every mistake is one line naming
 * the file, the piece (its id) and the place in it, and what's allowed there.
 *
 * The starter files (data/templates/ in the story and quest kind folders, and
 * src/uniqueHeroes/quests/data/_template.json) are checked too, so copying one always works.
 */
import eventsFile from '../quests/story/data/events.json'
import piecesFile from '../quests/story/data/pieces.json'
import { NEW_GAME_BOOK_PAGES } from '../config/newGameBook'
import { BOSS_QUEST_KIND, QUEST_KIND_PROBLEMS } from '../quests/kinds/questKinds'
import { bossQuestStoryProblems } from '../quests/kinds/bossQuestKind'
import { snippetProblems } from '../quests/kinds/kindSnippets'
import { STORY, STORY_PROBLEMS } from '../quests/story/library'
import { storyLibraryProblems } from '../quests/story/storyCheck'
import { storyTemplateProblems } from '../quests/story/storyTemplates'
import { storyBookProblems } from '../ui/info/previews/storyBookCheck'
import { QUEST_FILE_PROBLEMS, UNIQUE_QUESTS } from '../uniqueHeroes/quests/questBook'
import { bookProblems, questProblems } from '../uniqueHeroes/quests/questCheck'
import { readQuestFiles } from '../uniqueHeroes/quests/questFiles'
import { fileNameOf } from './fileNames'
import { hasPublicPicture, STORY_KNOWN_NAMES, UNIQUE_QUEST_KNOWN_NAMES } from './knownFiles'

/** One kind of content: its name, the README that says how to add to it, and every mistake in it now. */
export interface ContentArea {
  name: string
  readme: string
  problems: string[]
}

/*
 * The starter files, as parsed JSON by path. import.meta.glob with `eager: true` imports every
 * file matching the pattern when the code is built, and `import: 'default'` gives each file's JSON.
 */
const STORY_TEMPLATES = import.meta.glob<unknown>('../quests/story/data/templates/*.json', { eager: true, import: 'default' })
const KIND_TEMPLATES = import.meta.glob<unknown>('../quests/kinds/data/templates/*.json', { eager: true, import: 'default' })
const UNIQUE_QUEST_TEMPLATES = import.meta.glob<unknown>('../uniqueHeroes/quests/data/_*.json', { eager: true, import: 'default' })

/** The path of every starter file the report checks, for the test that makes sure it finds them. */
export const STARTER_FILES: readonly string[] = [...Object.keys(STORY_TEMPLATES), ...Object.keys(KIND_TEMPLATES), ...Object.keys(UNIQUE_QUEST_TEMPLATES)].map(fileNameOf)

/** The quest events, locations and shared choices (src/quests/story/data/), and their starters. */
const storyProblems = (): string[] => [
  ...STORY_PROBLEMS,
  ...storyLibraryProblems(STORY, STORY_KNOWN_NAMES),
  ...storyTemplateProblems(STORY_TEMPLATES, { events: eventsFile, pieces: piecesFile }, STORY_KNOWN_NAMES),
]

/** The quest kinds (src/quests/kinds/data/), and their starters. */
const questKindProblems = (): string[] => [
  ...QUEST_KIND_PROBLEMS,
  ...bossQuestStoryProblems(BOSS_QUEST_KIND, STORY.villains),
  ...Object.entries(KIND_TEMPLATES).flatMap(([path, template]) => snippetProblems(template).map((problem) => `templates/${fileNameOf(path)}: ${problem}`)),
]

/** The unique heroes' quests and dialogue (src/uniqueHeroes/quests/data/), and the starter quest. */
const uniqueQuestProblems = (): string[] => {
  const templates = readQuestFiles(UNIQUE_QUEST_TEMPLATES)
  return [
    ...QUEST_FILE_PROBLEMS,
    ...bookProblems(UNIQUE_QUESTS, UNIQUE_QUEST_KNOWN_NAMES),
    ...templates.problems,
    // A starter is checked on its own, not in its hero's chain (its step is for the writer to set).
    ...Object.values(templates.quests).flatMap((quest) => questProblems(quest, UNIQUE_QUEST_KNOWN_NAMES)),
  ]
}

/** Every kind of content, with every mistake in it now (an area with none has an empty list). */
export const contentReport = (): ContentArea[] => [
  { name: 'Quest events, locations and shared choices', readme: 'src/quests/story/data/README.md', problems: storyProblems() },
  { name: 'Quest kinds (boss, camp and aid quests, expeditions)', readme: 'src/quests/kinds/data/README.md', problems: questKindProblems() },
  { name: 'Unique heroes’ quests and dialogue', readme: 'src/uniqueHeroes/quests/README.md', problems: uniqueQuestProblems() },
  { name: 'New game book pages', readme: 'src/config/newGameBook.README.md', problems: storyBookProblems(NEW_GAME_BOOK_PAGES, hasPublicPicture) },
]

/** The report as text to print: each area with a tick or its mistakes, and a last line with the total. */
export const contentReportText = (areas: readonly ContentArea[]): string => {
  const lines = areas.flatMap((area) =>
    area.problems.length === 0 ? [`ok  ${area.name}`] : [`${area.problems.length} mistake(s)  ${area.name} (how to: ${area.readme})`, ...area.problems.map((problem) => `    ${problem}`)],
  )
  const total = areas.reduce((sum, area) => sum + area.problems.length, 0)
  return [...lines, '', total === 0 ? 'All content checks passed.' : `${total} mistake(s) in the content. Fix each line above (it names the file, the piece and the place in it).`].join('\n')
}
