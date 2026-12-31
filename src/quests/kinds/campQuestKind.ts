/**
 * The quest to clear a bandit camp, read from data/campQuests.json.
 *
 * While bandits camp on a village's road, the quest board offers one of these for that
 * road (see fillQuestBoard in ../questBoard.ts). It's a usual boss quest that gets this
 * name and pays `rewardBonus` times as much; winning it clears the camp.
 */
import { blanksIn } from '../story/fillBlanks'
import { JsonReader } from './jsonReader'

/** The file's name, as its mistakes name it. */
const FILE = 'campQuests.json'

/** Everything in campQuests.json, checked. */
export interface CampQuestKind {
  /** Like "the bandit camp on the road to {village}": {village} is filled with the village's name. */
  name: string
  /** The reward is the usual quest's times this (1.5 pays half as much again). */
  rewardBonus: number
}

/** Reads campQuests.json (as loaded JSON): the settings with safe values, and every mistake in plain words. */
export const readCampQuests = (raw: unknown): { kind: CampQuestKind; problems: string[] } => {
  const reader = new JsonReader(FILE)
  const file = reader.object(raw, [], 'needs to be an object { ... }.')
  reader.onlyFields(file, ['name', 'rewardBonus'], [])
  const name = reader.text(file, 'name', [])
  for (const blank of blanksIn(name)) {
    if (blank !== 'village') reader.note([], `unknown blank {${blank}} in "name" (a camp quest’s name can only use {village}).`)
  }
  const kind: CampQuestKind = { name, rewardBonus: reader.number(file, 'rewardBonus', [], { atLeast: 0 }) }
  return { kind, problems: reader.problems }
}
