/**
 * Encyclopedia entries for scouting parties (n): sending heroes on an expedition without you, and
 * the formula for their chance, in plain words. Every number comes from src/config/scoutingParties.ts
 * (and the challenge ratings and experience from expeditions.json), so the text changes with them.
 * The rules themselves are in src/quests/expeditions/scouting/.
 */
import {
  ARROWS_PER_STOP_PER_ARCHER,
  CLOSE_CALL_EXPERIENCE_SHARE,
  CLOSE_CALL_HAUL_SHARE,
  CLOSE_CALL_MARGIN,
  CRYSTALS_PER_STOP_PER_CASTER,
  FOOD_PER_STOP_PER_HERO,
  GUNPOWDER_PER_STOP_PER_GUN,
  GUNPOWDER_PER_STOP_PER_MORTAR,
  MEDICINE_PER_STOP_PER_HERO,
  POWER_NEEDED_PER_CR_STOP,
  POWER_PER_GEAR_POINT,
  POWER_PER_LEVEL,
  POWER_SHARE_OF_CHANCE,
  REVERENCE_PER_STOP_PER_PRIEST,
  SCOUTING_CHANCE_MAX,
  SCOUTING_CHANCE_MIN,
  SCOUTING_MS_PER_STOP,
  SCOUTING_PARTIES_AT_ONCE,
  SCOUTING_PARTY_MAX,
  SCOUTING_PARTY_MIN,
  SCOUTING_WORN_OUT_MS,
  SUCCESS_HAUL_SHARE,
  SUPPLY_BONUS_PER_KIND,
} from '../config/scoutingParties'
import { EXPEDITION_KIND } from '../quests/kinds/questKinds'
import { EXPEDITION_RISKS } from '../quests/kinds/expeditionKind'
import type { InfoEntry } from './infoEntry'

/** The line under the section's heading. */
export const SCOUTING_INTRO =
  'Instead of going on an expedition yourself, send a few heroes from its card. Nothing is played: they’re away for a while, and one roll when they get back says how it went.'

/** The four entries: who goes, the chance, supplies, and what each outcome brings home. */
export const scoutingEntries = (): InfoEntry[] => {
  return [whoGoesEntry(), chanceEntry(), suppliesEntry(), outcomesEntry()]
}

/** A share as a whole percent, like "75%" for 0.75. */
const percent = (share: number): string => {
  return `${Math.round(share * 100)}%`
}

/** Milliseconds as whole minutes. */
const minutesOf = (ms: number): number => {
  return Math.round(ms / 60_000)
}

/** Who can go, how many parties, and how long they're away. */
const whoGoesEntry = (): InfoEntry => {
  return {
    id: 'scouting-who',
    name: 'Who goes',
    facts: [
      `${SCOUTING_PARTY_MIN} to ${SCOUTING_PARTY_MAX} heroes, never your own character. Unique heroes can go; ship captains can’t.`,
      `Up to ${SCOUTING_PARTIES_AT_ONCE} parties can be out at once, even while you’re on a quest or an expedition. Sending one takes the card, and a new one comes up.`,
      `They’re away ${minutesOf(SCOUTING_MS_PER_STOP)} minutes for each stop, and time with the game closed counts. Until they’re back they can’t go on a quest, an expedition or another party.`,
    ],
  }
}

/** The power, the power needed and the chance. */
const chanceEntry = (): InfoEntry => {
  const ratings = EXPEDITION_RISKS.map((risk) => `${EXPEDITION_KIND.risks[risk].label} ${EXPEDITION_KIND.risks[risk].challengeRating}`).join(', ')
  return {
    id: 'scouting-chance',
    name: 'The chance',
    facts: [
      `Each hero’s power is their level × ${POWER_PER_LEVEL}, plus ${POWER_PER_GEAR_POINT} for each gear point: the attack, armor, spell power and miracle power their gear adds, their amulet’s stat points, and a unique hero’s own gear with its upgrades (not what the gear cost). The party’s power is everyone’s added up.`,
      `The power needed is ${POWER_NEEDED_PER_CR_STOP} × the challenge rating × the stops. The challenge rating comes from the card’s risk: ${ratings}.`,
      `The chance is ${POWER_SHARE_OF_CHANCE} × the party’s power ÷ the power needed, plus the supply bonus, never below ${percent(SCOUTING_CHANCE_MIN)} or above ${percent(SCOUTING_CHANCE_MAX)}.`,
    ],
  }
}

/** "Enough" of each supply, and the bonus for sending it. */
const suppliesEntry = (): InfoEntry => {
  return {
    id: 'scouting-supplies',
    name: 'Supplies',
    facts: [
      `“Enough” for each stop: ${ARROWS_PER_STOP_PER_ARCHER} arrows for each hero with a bow or crossbow; ${GUNPOWDER_PER_STOP_PER_GUN} gunpowder for each musket or pistols, ${GUNPOWDER_PER_STOP_PER_MORTAR} for a mortar; ${CRYSTALS_PER_STOP_PER_CASTER} magic crystals for each hero who knows a spell (Fae talents need none); ${REVERENCE_PER_STOP_PER_PRIEST} reverence for each hero who knows a miracle; ${FOOD_PER_STOP_PER_HERO} food and ${MEDICINE_PER_STOP_PER_HERO} medicine for every hero.`,
      `Each kind the party can use adds up to ${percent(SUPPLY_BONUS_PER_KIND)} to the chance: all of it for “enough”, part of it for part. Kinds nobody can use (arrows with no archer) add nothing and aren’t taken.`,
      'They use up to “enough” of each kind, and the rest comes back, whatever happens.',
    ],
  }
}

/** What each outcome brings home. */
const outcomesEntry = (): InfoEntry => {
  const experience = EXPEDITION_KIND.experiencePerStop
  return {
    id: 'scouting-results',
    name: 'How it went',
    facts: [
      `Success: ${percent(SUCCESS_HAUL_SHARE)} of the card’s haul comes home (copper to your money, the rest to the store), and each hero earns ${experience} experience for each stop.`,
      `Close call (the roll missed by ${Math.round(CLOSE_CALL_MARGIN * 100)} points or less): ${percent(CLOSE_CALL_HAUL_SHARE)} of the haul, and ${percent(CLOSE_CALL_EXPERIENCE_SHARE)} of the experience.`,
      `Failure: nothing comes home and nobody dies, but the heroes are worn out for ${minutesOf(SCOUTING_WORN_OUT_MS)} minutes and can’t go anywhere.`,
      'Either way a letter comes to the Mail naming the heroes, how it went and what came home.',
    ],
  }
}
