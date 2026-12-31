/**
 * The usual quests on the quest board, read from data/bossQuests.json.
 *
 * Every usual quest ends in a battle with a villain (a boss). The file says how many the
 * board shows, how many stops they have, what they pay, how tough their enemies are, and
 * lists the quests themselves. A quest in the list is a name like "the stolen bell of {place}",
 * and it can also pin down its villain, town, stops, reward and challenge rating; whatever
 * it leaves out is rolled (see rollQuestOffer in ../questBoard.ts).
 */
import { blanksIn } from '../story/fillBlanks'
import { JsonReader, type Fields, type Where } from './jsonReader'

/** The file's name, as its mistakes name it. */
const FILE = 'bossQuests.json'

/** The one blank a quest's name can use: the town it's for. */
const QUEST_NAME_BLANKS = ['place']

/** A quest's reward, where it pins one down: copper paid on coming home and experience for each party member. */
export interface FixedReward {
  copper?: number
  experience?: number
}

/** One quest in the board's list. Only `name` and `weight` are always there; the rest is rolled when left out. */
export interface BossQuestTemplate {
  /** Like "the stolen bell of {place}": {place} is filled with the quest's town. */
  name: string
  /** How likely the board is to pick it: 2 is twice as likely as 1, 0 turns it off. 1 when left out. */
  weight: number
  /** The villain at the end, exactly as in events.json "villains". Rolled when left out. */
  villain?: string
  /** The town in the name (and in the events, as {place}). Rolled from events.json "places" when left out. */
  place?: string
  /** How many stops. Rolled between stops.min and stops.max when left out. */
  stops?: number
  /** Copper and experience. Each left out is worked out from the stops (rewardPerStop). */
  reward?: FixedReward
  /** How tough the enemies are (1 is the usual). The file's challengeRating when left out. */
  challengeRating?: number
}

/** Everything in bossQuests.json, checked. */
export interface BossQuestKind {
  /** How many usual quests the board shows at once. */
  boardSize: number
  /** A quest has between this many stops, fewest and most. */
  stops: { min: number; max: number }
  /** What each stop is worth when the party comes home: copper, and experience for each member. */
  rewardPerStop: { copper: number; experience: number }
  /** How tough the enemies are on a quest that doesn't say (see src/config/challengeRating.ts). */
  challengeRating: number
  /** The quests the board picks from. */
  quests: BossQuestTemplate[]
}

/** Reads bossQuests.json (as loaded JSON): the settings with safe values, and every mistake in plain words. */
export const readBossQuests = (raw: unknown): { kind: BossQuestKind; problems: string[] } => {
  const reader = new JsonReader(FILE)
  const file = reader.object(raw, [], 'needs to be an object { ... }.')
  reader.onlyFields(file, ['boardSize', 'stops', 'rewardPerStop', 'challengeRating', 'quests'], [])
  const kind: BossQuestKind = {
    boardSize: reader.number(file, 'boardSize', [], { whole: true, atLeast: 1 }),
    stops: readStops(reader, file),
    rewardPerStop: readRewardPerStop(reader, file),
    challengeRating: reader.number(file, 'challengeRating', [], { whole: true, atLeast: 1 }),
    quests: readQuests(reader, file),
  }
  return { kind, problems: reader.problems }
}

/** The fewest and most stops, and a mistake if the fewest is more than the most. */
const readStops = (reader: JsonReader, file: Fields): BossQuestKind['stops'] => {
  const stops = reader.objectField(file, 'stops', [])
  reader.onlyFields(stops, ['min', 'max'], ['stops'])
  const min = reader.number(stops, 'min', ['stops'], { whole: true, atLeast: 1 })
  const max = reader.number(stops, 'max', ['stops'], { whole: true, atLeast: 1 })
  if (max < min) reader.note(['stops'], `"max" needs to be at least "min" (${min}).`)
  return { min, max }
}

/** The copper and experience each stop is worth. */
const readRewardPerStop = (reader: JsonReader, file: Fields): BossQuestKind['rewardPerStop'] => {
  const reward = reader.objectField(file, 'rewardPerStop', [])
  reader.onlyFields(reward, ['copper', 'experience'], ['rewardPerStop'])
  return {
    copper: reader.number(reward, 'copper', ['rewardPerStop'], { whole: true, atLeast: 0 }),
    experience: reader.number(reward, 'experience', ['rewardPerStop'], { whole: true, atLeast: 0 }),
  }
}

/** Every quest in the list, and a mistake if there are none or they're all turned off. */
const readQuests = (reader: JsonReader, file: Fields): BossQuestTemplate[] => {
  const quests = reader.list(file, 'quests', []).map((raw, index) => readQuest(reader, raw, index))
  if (Array.isArray(file.quests) && quests.length === 0) reader.note([], '"quests" needs at least one quest.')
  else if (quests.length > 0 && quests.every((quest) => quest.weight === 0)) reader.note([], 'every quest has weight 0, so the board has nothing to offer.')
  return quests
}

/** How a quest is named in a mistake: 'quest 2 ("the buried crown of {place}")', or 'quest 2' with no name. */
export const questPlace = (raw: unknown, index: number): string => {
  const name = typeof raw === 'object' && raw !== null ? (raw as Fields).name : undefined
  return typeof name === 'string' && name.trim() !== '' ? `quest ${index + 1} ("${name}")` : `quest ${index + 1}`
}

/** One quest of the list: its name (with only blanks the board fills), its weight, and whatever else it pins down. */
const readQuest = (reader: JsonReader, raw: unknown, index: number): BossQuestTemplate => {
  const where = [questPlace(raw, index)]
  const fields = reader.object(raw, where, 'needs to be an object like { "name": "the stolen bell of {place}" }.')
  reader.onlyFields(fields, ['name', 'weight', 'villain', 'place', 'stops', 'reward', 'challengeRating'], where)
  const name = reader.text(fields, 'name', where)
  checkNameBlanks(reader, name, where)
  const quest: BossQuestTemplate = { name, weight: reader.optionalNumber(fields, 'weight', where, { atLeast: 0 }) ?? 1 }
  // Only the fields the quest sets go in, so a plain quest stays { name, weight }.
  const pinned: Partial<BossQuestTemplate> = {
    villain: reader.optionalText(fields, 'villain', where),
    place: reader.optionalText(fields, 'place', where),
    stops: reader.optionalNumber(fields, 'stops', where, { whole: true, atLeast: 1 }),
    reward: fields.reward === undefined ? undefined : readFixedReward(reader, fields, where),
    challengeRating: reader.optionalNumber(fields, 'challengeRating', where, { whole: true, atLeast: 1 }),
  }
  return { ...quest, ...withoutMissing(pinned) }
}

/** A quest's own reward: copper and experience, each optional. */
const readFixedReward = (reader: JsonReader, fields: Fields, where: Where): FixedReward => {
  const placeInside = [...where, 'reward']
  const reward = reader.objectField(fields, 'reward', where)
  reader.onlyFields(reward, ['copper', 'experience'], placeInside)
  return withoutMissing({
    copper: reader.optionalNumber(reward, 'copper', placeInside, { whole: true, atLeast: 0 }),
    experience: reader.optionalNumber(reward, 'experience', placeInside, { whole: true, atLeast: 0 }),
  })
}

/** A mistake for each blank in the name that the board can't fill (only {place} works). */
const checkNameBlanks = (reader: JsonReader, name: string, where: Where): void => {
  for (const blank of blanksIn(name)) {
    if (!QUEST_NAME_BLANKS.includes(blank)) reader.note(where, `unknown blank {${blank}} (a quest name can only use {place}).`)
  }
}

/** The object without the fields that are undefined (so a quest that doesn't pin something down has no such field at all). */
const withoutMissing = <T extends object>(value: T): T => {
  return Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined)) as T
}

/**
 * Mistakes that need the story files to find: a quest whose villain isn't in events.json.
 * (Kept apart from readBossQuests so this file doesn't load the story; the tests run both.)
 */
export const bossQuestStoryProblems = (kind: BossQuestKind, villains: readonly string[]): string[] => {
  return kind.quests.flatMap((quest, index) =>
    quest.villain !== undefined && !villains.includes(quest.villain)
      ? [`${FILE}, ${questPlace(quest, index)}: the villain "${quest.villain}" isn’t one of the villains in src/quests/story/data/events.json.`]
      : [],
  )
}
