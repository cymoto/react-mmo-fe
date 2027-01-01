/**
 * Checks a snippet of quest kind data on its own: one quest for the boss quest list, a whole
 * camp quest file, one aid quest route, or what an expedition site holds. It's read beside the
 * real files, as if it had been pasted in, so the README's examples and the starter files in
 * data/templates/ can be checked to work as they are.
 */
import bossFile from './data/bossQuests.json'
import aidFile from './data/aidQuests.json'
import expeditionFile from './data/expeditions.json'
import { bossQuestStoryProblems, readBossQuests } from './bossQuestKind'
import { readCampQuests } from './campQuestKind'
import { readAidQuests } from './aidQuestKind'
import { readExpeditions } from './expeditionKind'
import { isFields } from './jsonReader'
import { STORY } from '../story/library'

/** The mistakes in one snippet, read as the kind of thing it looks like (none: an empty list). */
export const snippetProblems = (snippet: unknown): string[] => {
  if (!isFields(snippet)) return ['the snippet isn’t an object { ... }']
  if ('rewardBonus' in snippet) return readCampQuests(snippet).problems
  if ('foe' in snippet && 'enemies' in snippet) return readExpeditions({ ...expeditionFile, insides: { ...expeditionFile.insides, snippet } }).problems
  if ('label' in snippet && 'stops' in snippet) return readAidQuests({ ...aidFile, routes: { ...aidFile.routes, ground: snippet } }).problems
  if ('name' in snippet) {
    const { kind, problems } = readBossQuests({ ...bossFile, quests: [snippet] })
    return [...problems, ...bossQuestStoryProblems(kind, STORY.villains)]
  }
  return [`this snippet is none of the kinds that can be checked (a boss quest, a camp quest file, an aid route or an expedition site's insides): ${JSON.stringify(snippet)}`]
}
