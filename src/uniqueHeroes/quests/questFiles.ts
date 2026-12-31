/**
 * Reading the quest files in data/: each is a JSON file, like data/noelani-1.json, whose name is
 * the quest's id. Every file is checked against data/quest.schema.json (the same schema editors
 * like VS Code use to autocomplete and underline mistakes), so a file of the wrong shape (a
 * misspelled field, text where a number goes, a scene kind that isn't one) is left out of the
 * game with a plain message naming the file and the place in it, like
 *   Quest file "noelani-1.json", at scenes.inn.lines[2]: it needs "speaker".
 *
 * tests/questContent.test.ts fails with those messages, so `npm test` says exactly what to fix.
 * Whether the story itself makes sense (every scene can be reached, every speaker is known...)
 * is the data check's job, in questCheck.ts; it looks at the files that read fine here.
 */
import QUEST_SCHEMA_FILE from './data/quest.schema.json'
import { shapeProblems, type JsonSchema } from './jsonShape'
import type { UniqueQuest, UniqueQuestData } from './questTypes'

/**
 * The schema every quest file must fit. TypeScript reads a JSON file as its exact contents, which
 * is too narrow to pass for the general JsonSchema shape, so it's told ("as unknown as") that it is one.
 */
const QUEST_SCHEMA = QUEST_SCHEMA_FILE as unknown as JsonSchema

/** The quests read from some files, by id, and every shape mistake found in the files left out. */
export interface ReadQuestFiles {
  quests: Record<string, UniqueQuest>
  problems: string[]
}

/** The quest id a file's path gives: its name without the folder or ".json" ("./data/noelani-1.json" is "noelani-1"). */
export const questIdFromPath = (path: string): string => {
  return fileNameOf(path).replace(/\.json$/, '')
}

/** A file's name without its folder ("./data/noelani-1.json" is "noelani-1.json"). */
const fileNameOf = (path: string): string => path.replace(/^.*\//, '')

/** Reads quest files (the parsed JSON of each, by its path) into quests by id, leaving out any of the wrong shape. */
export const readQuestFiles = (files: Record<string, unknown>): ReadQuestFiles => {
  const read: ReadQuestFiles = { quests: {}, problems: [] }
  for (const [path, json] of Object.entries(files)) {
    const problems = shapeProblems(json, QUEST_SCHEMA).map((problem) => `Quest file "${fileNameOf(path)}", ${problem}`)
    if (problems.length > 0) read.problems.push(...problems)
    else read.quests[questIdFromPath(path)] = questFromJson(questIdFromPath(path), json as UniqueQuestData)
  }
  return read
}

/** A quest from a file of the right shape, with its id, and without the "$schema" line that's only there for editors. */
const questFromJson = (id: string, json: UniqueQuestData & { $schema?: string }): UniqueQuest => {
  const quest: UniqueQuest & { $schema?: string } = { ...json, id }
  delete quest.$schema
  return quest
}
