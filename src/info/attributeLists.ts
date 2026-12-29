/**
 * The lists every stat gets on the Info tab, built the same way for each one:
 * the gear that needs it, the gear that raises it, the spells it unlocks and
 * the quest choices that check it. They come from the gear and spell catalogs
 * and the story, so they change with the game.
 *
 * Used by attributeEntries.ts, which adds each stat's own rules on top.
 */
import { SPELL_IDS, SPELLS } from '../battle/magic/spells'
import { GEAR_IDS, gearInfo, type GearInfo } from '../gear/gear'
import { STAT_INFO, type StatName } from '../heroes/stats'
import { STORY } from '../quests/story/library'
import { statForCode } from '../quests/story/statCodes'
import type { Condition, StoryChoice } from '../quests/story/types'

/** Every list line that has something in it for this stat. */
export const listFacts = (stat: StatName): string[] => {
  const lists: [string, string][] = [
    ['Weapons that hit with it instead of Strength', gearNames((info) => info.attackStat === stat && stat !== 'strength')],
    ['Needed to wield', needsList(stat, 'weapon')],
    ['Needed to wear', needsList(stat, 'armor')],
    ['Raised by', raisedByList(stat)],
    ['To learn', learnList(stat)],
    ['To cast', stat === 'agility' ? castList() : ''],
    ['Quest choices that need it', questChoicesText(stat)],
  ]
  return lists.filter(([, list]) => list !== '').map(([label, list]) => `${label}: ${list}`)
}

/** Names of the gear that fits, joined: "Dagger, Parrying knife". */
export const gearNames = (fits: (info: GearInfo) => boolean): string => {
  return GEAR_IDS.map(gearInfo)
    .filter(fits)
    .map((info) => info.name)
    .join(', ')
}

/** "Short sword 3, Great axe 6": the weapons (or armor) that need this stat, with how much. */
const needsList = (stat: StatName, slot: GearInfo['slot']): string => {
  return GEAR_IDS.map(gearInfo)
    .filter((info) => info.slot === slot && info.needs[stat])
    .map((info) => `${info.name} ${info.needs[stat]}`)
    .join(', ')
}

/** "Combat suit +2": gear that raises this stat while worn. */
const raisedByList = (stat: StatName): string => {
  return GEAR_IDS.map(gearInfo)
    .filter((info) => (info.statBonus?.[stat] ?? 0) > 0)
    .map((info) => `${info.name} +${info.statBonus?.[stat]}`)
    .join(', ')
}

/** "Firebolt 3, Haste 3": the spells and miracles that need this stat to learn. */
const learnList = (stat: StatName): string => {
  return SPELL_IDS.map((id) => SPELLS[id])
    .filter((spell) => spell.learnNeeds[stat])
    .map((spell) => `${spell.name} ${spell.learnNeeds[stat]}`)
    .join(', ')
}

/** "Firebolt 3, Haste 2": the spells that need Agility (after armor) to cast. */
const castList = (): string => {
  return SPELL_IDS.map((id) => SPELLS[id])
    .filter((spell) => spell.castAgility > 0)
    .map((spell) => `${spell.name} ${spell.castAgility}`)
    .join(', ')
}

/** "6 (Faith 5)": how many quest choices (events' and shared) only show when someone has enough of this stat. */
const questChoicesText = (stat: StatName): string => {
  const needs = allQuestChoices()
    .map((choice) => statNeedIn(choice.requires, stat))
    .filter((need): need is number => need !== undefined)
  if (needs.length === 0) return ''
  const lowest = Math.min(...needs)
  const highest = Math.max(...needs)
  const range = lowest === highest ? `${lowest}` : `${lowest} to ${highest}`
  return `${needs.length} (${STAT_INFO[stat].label} ${range})`
}

/** Every choice of every event, and the shared choices. */
const allQuestChoices = (): StoryChoice[] => {
  return [...STORY.events.flatMap((event) => event.choices), ...STORY.rules]
}

/** The "atLeast" of a { stat, atLeast } condition on this stat, or undefined for any other condition. */
const statNeedIn = (condition: Condition | undefined, stat: StatName): number | undefined => {
  if (typeof condition !== 'object' || statForCode(condition.stat) !== stat) return undefined
  return typeof condition.atLeast === 'number' ? condition.atLeast : undefined
}
