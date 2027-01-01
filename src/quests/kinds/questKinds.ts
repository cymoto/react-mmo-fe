/**
 * The quest kinds, loaded and checked once when the game starts: the usual (boss) quests,
 * the bandit camp quests, the aid quests and the expeditions (the Expeditions tab).
 * Each kind's numbers and lists live in a JSON file in data/ (see data/README.md), so adding
 * a quest or changing a reward needs no code.
 *
 * The config files (src/config/quests.ts and src/config/aidQuests.ts) pass these numbers on
 * under their old names, so the rules read them the same way as before.
 */
import bossFile from './data/bossQuests.json'
import campFile from './data/campQuests.json'
import aidFile from './data/aidQuests.json'
import expeditionFile from './data/expeditions.json'
import { readBossQuests } from './bossQuestKind'
import { readCampQuests } from './campQuestKind'
import { readAidQuests } from './aidQuestKind'
import { readExpeditions } from './expeditionKind'

const boss = readBossQuests(bossFile)
const camp = readCampQuests(campFile)
const aid = readAidQuests(aidFile)
const expedition = readExpeditions(expeditionFile)

/** The usual quests: the board's size, stops, rewards and the list of quests (data/bossQuests.json). */
export const BOSS_QUEST_KIND = boss.kind
/** The bandit camp quest's name and bonus (data/campQuests.json). */
export const CAMP_QUEST_KIND = camp.kind
/** The aid quests' numbers and routes (data/aidQuests.json). */
export const AID_QUEST_KIND = aid.kind

/** The expeditions' numbers, risks, resources and what sites can hold (data/expeditions.json; the Expeditions tab). */
export const EXPEDITION_KIND = expedition.kind

/** Every mistake in the four files. The content report (src/contentCheck/contentReport.ts) lists these. */
export const QUEST_KIND_PROBLEMS = [...boss.problems, ...camp.problems, ...aid.problems, ...expedition.problems]
