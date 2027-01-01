/**
 * Encyclopedia entries for expeditions (the Expeditions tab): trips out for one resource, with
 * sites to raid and a haul at the end. Every number comes from src/quests/kinds/data/expeditions.json
 * (through EXPEDITION_KIND), so the Info tab changes with it. The rules are in src/quests/expeditions/.
 */
import { MAX_PARTY } from '../config/quests'
import { formatMoney } from '../economy/money'
import { RESOURCE_KINDS, RESOURCE_LABELS, type ResourceKind } from '../map/resources'
import { EXPEDITION_RISKS } from '../quests/kinds/expeditionKind'
import { EXPEDITION_KIND } from '../quests/kinds/questKinds'
import type { InfoEntry } from './infoEntry'

/** The line under the section's heading. */
export const EXPEDITIONS_INTRO =
  'Trips out for one resource, picked on the Expeditions tab. A trip is a few event stops and no villain, and brings its resource home to the kingdom’s store.'

/** The four entries: the board, the risk, sites, and the haul. */
export const expeditionEntries = (): InfoEntry[] => {
  return [boardEntry(), riskEntry(), sitesEntry(), haulEntry()]
}

/** "Copper 1 bronze, Gunpowder 20, ...": what each stop of each resource's trip brings home at Low risk. */
const haulsPerStop = (): string => {
  return RESOURCE_KINDS.map((kind) => `${RESOURCE_LABELS[kind]} ${haulAmount(kind)}`).join(', ')
}

/** One resource's haul per stop in words: copper as money, the rest as a plain count. */
const haulAmount = (kind: ResourceKind): string => {
  const perStop = EXPEDITION_KIND.resources[kind].haulPerStop
  return kind === 'copper' ? formatMoney(perStop) : String(perStop)
}

/** The board and who goes. */
const boardEntry = (): InfoEntry => {
  const { stops } = EXPEDITION_KIND
  return {
    id: 'expedition-board',
    name: 'The board',
    facts: [
      `One card for each of the ${RESOURCE_KINDS.length} resources, with its haul, its stops (${stops.min} to ${stops.max}) and its risk. Taking one rolls a new card for that resource`,
      'Free and with no timer, but it takes the quest slot: no quest while a trip is out, and no trip while a quest is',
      `Up to ${MAX_PARTY} heroes go, unique heroes too but no ship’s captain. Your own character goes only if you pick them (picked at first); then if they fall, the trip fails`,
      'A card can instead go to a scouting party (see Scouting parties below)',
    ],
  }
}

/** The three risks: how much more haul, and how tough the enemies. */
const riskEntry = (): InfoEntry => {
  const risks = EXPEDITION_RISKS.map((id) => {
    const risk = EXPEDITION_KIND.risks[id]
    return `${risk.label}: ${risk.haulTimes}x the haul, enemies at challenge rating ${risk.challengeRating}`
  })
  return { id: 'expedition-risk', name: 'Risk', facts: [`Each card rolls one risk. ${risks.join('; ')}`] }
}

/** "the fire drakes +50%, ..., nobody (just going in) +10%": each thing a site can hold and its haul bonus. */
const siteBonuses = (): string => {
  return Object.values(EXPEDITION_KIND.insides)
    .map((inside) => `${inside.enemies.length === 0 ? 'an empty site (just going in)' : inside.foe} +${inside.bonusPercent}%`)
    .join(', ')
}

/** Sites: what's inside, the Wisdom hints, and the choices. */
const sitesEntry = (): InfoEntry => {
  const { wisdom, fightBonusPercent } = EXPEDITION_KIND
  return {
    id: 'expedition-sites',
    name: 'Sites',
    facts: [
      'Some stops are sites (a cave, an old mine, a ruined tower...): what is inside is rolled in secret. The party can scout ahead, go in and fight, sneak past or leave it',
      `With Wisdom ${wisdom.hint} or more the party reads a hint of what is inside; with ${wisdom.count} or more, roughly how many too`,
      `Beating what is inside grows the haul: ${siteBonuses()}. Sneaking past earns half that, and any other won fight +${fightBonusPercent}%. A lost fight fails the trip: no haul`,
    ],
  }
}

/** The haul and what else comes home. */
const haulEntry = (): InfoEntry => {
  const { experiencePerStop } = EXPEDITION_KIND
  return {
    id: 'expedition-haul',
    name: 'The haul',
    facts: [
      'The last stop is a haul event for the trip’s resource. The haul is the resource’s amount per stop × the stops × the risk’s times, then grows (or shrinks) by every percent the trip earned on the way',
      `Per stop: ${haulsPerStop()}`,
      `Coming home the haul goes to the kingdom’s store (copper to your money), and each hero earns ${experiencePerStop} experience a stop. Nothing else: no reward, no loot, and no town opens`,
    ],
  }
}
