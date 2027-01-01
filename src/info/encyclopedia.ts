/**
 * The encyclopedia: the six attributes, every weapon and armor (and their tiers, and amulets),
 * spell, miracle, item, unique hero, garrison troop, village building, ship (and the port's wall
 * cannon), enemy kind and boss, how quests, expeditions and scouting parties work, and every quest
 * event, with what it does, as plain lines of text for the Info tab.
 *
 * It's built straight from the config files (src/config/), so changing a
 * number there changes what the Info tab says too.
 *
 * This file puts the sections together; each kind of entry is written in its own file:
 *   gearEntries.ts    weapons and armor
 *   gearTierEntries.ts the gear tiers (Copper up to Red diamond) and amulets
 *   spellEntries.ts   spells and miracles
 *   itemEntries.ts    the Bazaar's usable items (potions and holy water)
 *   uniqueHeroEntries.ts the unique heroes (uniqueHeroKit.ts words their weapons and skills)
 *   troopEntries.ts   garrison troops (and a troop's battle numbers as one line)
 *   buildingEntries.ts the village buildings
 *   shipEntries.ts    the port's ships, the pirates' ships and the wall cannon
 *   attributeEntries.ts the six stats and what each one does
 *   attributeLists.ts the lists every stat gets (gear that needs it, spells it unlocks...)
 *   enemyEntries.ts   enemy kinds (and what challenge rating does to them)
 *   bossEntries.ts    the bosses (the villain at the end of each quest)
 *   questEntries.ts   the Quest board: usual quests, unlocking towns, bandit camps, aid quests, giving up
 *   expeditionEntries.ts expeditions: the board, risk, sites and the haul
 *   scoutingEntries.ts scouting parties: sending heroes on an expedition without you, and their chance
 *   eventEntries.ts   every quest event, in groups, and the shared choices
 *   eventWords.ts     an event's conditions and story text in words
 *   outcomeWords.ts   what a quest choice does, in words (rewards, losses, checks and their odds)
 *   entrySearch.ts    the search box for long sections
 *   infoEntry.ts      what an entry is, and wording they share
 */
import { BOSS_BASE_HP, BOSS_HP_PER_ADVENTURER, ENEMIES } from '../config/enemies'
import { SAILORS_TO_SAIL } from '../config/port'
import { STAT_ROLL_AT_NEED, STAT_ROLL_CEILING, STAT_ROLL_FLOOR, STAT_ROLL_PER_POINT } from '../config/quests'
import { TROOP_KINDS } from '../config/troops'
import { gearInSection, spellsOfSchool } from '../gear/storeSections'
import { challengeRatingIntro, enemyEntry } from './enemyEntries'
import { attributeEntries } from './attributeEntries'
import { bossEntries } from './bossEntries'
import { BUILDINGS_INTRO, buildingEntries } from './buildingEntries'
import { EXPEDITIONS_INTRO, expeditionEntries } from './expeditionEntries'
import { gearTierEntries } from './gearTierEntries'
import { ITEMS_INTRO, itemEntries } from './itemEntries'
import { QUESTS_INTRO, questEntries } from './questEntries'
import { UNIQUE_HEROES_INTRO, uniqueHeroEntries } from './uniqueHeroEntries'
import { SCOUTING_INTRO, scoutingEntries } from './scoutingEntries'
import { eventGroups } from './eventEntries'
import { gearEntry } from './gearEntries'
import type { InfoEntry, InfoGroup } from './infoEntry'
import { shipEntries } from './shipEntries'
import { spellEntry } from './spellEntries'
import { troopEntry } from './troopEntries'

// The screens import these from here, so they stay available under this file's name.
export type { InfoEntry, InfoGroup } from './infoEntry'
export { troopEntryId, troopNumbersText } from './troopEntries'

export interface InfoSection {
  id:
    | 'attributes'
    | 'melee'
    | 'ranged'
    | 'armor'
    | 'gearTiers'
    | 'spells'
    | 'miracles'
    | 'items'
    | 'uniqueHeroes'
    | 'troops'
    | 'buildings'
    | 'ships'
    | 'enemies'
    | 'bosses'
    | 'quests'
    | 'expeditions'
    | 'scouting'
    | 'events'
  title: string
  /**
   * What kind of picture the entries have, so the screen knows where to find it.
   * 'event' uses the entry's own picture name; 'none' has no pictures (the attributes, items, buildings...).
   */
  art: 'gear' | 'spell' | 'troop' | 'ship' | 'enemy' | 'boss' | 'event' | 'none'
  /** The entries, for a section that isn't split into groups (empty for one that is). */
  entries: InfoEntry[]
  /** For a long section (the quest events): its entries in groups under small headings, with a search box. */
  groups?: InfoGroup[]
  /** A line under the heading that explains the whole section, or left out. */
  intro?: string
}

/** Who is looking at the Info tab. Only admins (see the Admin tab) see the quest events. */
export interface InfoViewer {
  isAdmin: boolean
}

/**
 * Every section of the Info tab, in order. The quest events are only there for
 * an admin, since they give away what every choice does (left out, nobody is an admin).
 */
export const infoSections = (viewer: InfoViewer = { isAdmin: false }): InfoSection[] => {
  const everyone = [
    attributesSection(),
    ...gearSections(),
    itemsSection(),
    uniqueHeroesSection(),
    troopsSection(),
    buildingsSection(),
    shipsSection(),
    enemiesSection(),
    bossesSection(),
    questsSection(),
    expeditionsSection(),
    scoutingSection(),
  ]
  return viewer.isAdmin ? [...everyone, eventsSection()] : everyone
}

/** The six stats. */
const attributesSection = (): InfoSection => {
  return {
    id: 'attributes',
    title: 'Attributes',
    art: 'none',
    intro: 'The six stats every adventurer has, and what each one changes. Gear can raise or lower them (the numbers below use the stats after gear).',
    entries: attributeEntries(),
  }
}

/** The armory's weapons and armor, their tiers and amulets, then the spells and miracles, one section each. */
const gearSections = (): InfoSection[] => {
  return [
    { id: 'melee', title: 'Melee weapons', art: 'gear', entries: gearInSection('melee').map(gearEntry) },
    { id: 'ranged', title: 'Ranged weapons', art: 'gear', entries: gearInSection('ranged').map(gearEntry) },
    { id: 'armor', title: 'Armor', art: 'gear', entries: gearInSection('armor').map(gearEntry) },
    { id: 'gearTiers', title: 'Gear tiers and amulets', art: 'none', entries: gearTierEntries() },
    {
      id: 'spells',
      title: 'Spells',
      art: 'spell',
      intro: 'The kingdom unlocks each spell at the Magic Academy with magic crystals, one step of a path at a time; then each hero with the Intelligence is taught it for copper.',
      entries: spellsOfSchool('spell').map(spellEntry),
    },
    {
      id: 'miracles',
      title: 'Miracles',
      art: 'spell',
      intro: 'The kingdom unlocks each miracle at the Temple with reverence, one step of a path at a time; then each hero with the Faith is taught it for copper.',
      entries: spellsOfSchool('miracle').map(spellEntry),
    },
  ]
}

/** The Bazaar's usable items. */
const itemsSection = (): InfoSection => {
  return { id: 'items', title: 'Items', art: 'none', intro: ITEMS_INTRO, entries: itemEntries() }
}

/** The unique heroes: Noelani, Vairess, Penelope... */
const uniqueHeroesSection = (): InfoSection => {
  return { id: 'uniqueHeroes', title: 'Unique heroes', art: 'none', intro: UNIQUE_HEROES_INTRO, entries: uniqueHeroEntries() }
}

/** The buildings a village can build. */
const buildingsSection = (): InfoSection => {
  return { id: 'buildings', title: 'Village buildings', art: 'none', intro: BUILDINGS_INTRO, entries: buildingEntries() }
}

/** The Quest board: usual quests, unlocking towns, camps, aid quests and giving up. */
const questsSection = (): InfoSection => {
  return { id: 'quests', title: 'Quests', art: 'none', intro: QUESTS_INTRO, entries: questEntries() }
}

/** Expeditions: trips for one resource. */
const expeditionsSection = (): InfoSection => {
  return { id: 'expeditions', title: 'Expeditions', art: 'none', intro: EXPEDITIONS_INTRO, entries: expeditionEntries() }
}

/** The troops a village's garrison hires. */
const troopsSection = (): InfoSection => {
  return {
    id: 'troops',
    title: 'Garrison troops',
    art: 'troop',
    intro: 'Hired at a village’s garrison. They guard the village and ride with its convoys, and you lead them when raiders attack.',
    entries: TROOP_KINDS.map(troopEntry),
  }
}

/** The port's ships, the pirates' ships and the wall cannon. */
const shipsSection = (): InfoSection => {
  return {
    id: 'ships',
    title: 'Ships',
    art: 'ship',
    intro: `The port town opens when you win the quest on the Quest board that names it. Its Shipyard builds the first three; pirates sail the next three. A ship needs ${SAILORS_TO_SAIL} sailor to sail, and 1 more for each cannon it fires in a turn.`,
    entries: shipEntries(),
  }
}

/** Every enemy kind (src/config/enemies.ts). */
const enemiesSection = (): InfoSection => {
  return {
    id: 'enemies',
    title: 'Enemies',
    art: 'enemy',
    intro: challengeRatingIntro(),
    entries: Object.entries(ENEMIES).map(([kind, stats]) => enemyEntry(kind, stats)),
  }
}

/** The villains at the end of the quests. */
const bossesSection = (): InfoSection => {
  return { id: 'bosses', title: 'Bosses', art: 'boss', intro: bossesIntro(), entries: bossEntries() }
}

/** Scouting parties: sending heroes on an expedition without you, and how their chance works. */
const scoutingSection = (): InfoSection => {
  return { id: 'scouting', title: 'Scouting parties', art: 'none', intro: SCOUTING_INTRO, entries: scoutingEntries() }
}

/** Every quest event, in groups with a search box. */
const eventsSection = (): InfoSection => {
  return {
    id: 'events',
    title: 'Quest events',
    art: 'event',
    intro: eventsIntro(),
    entries: [],
    groups: eventGroups(),
  }
}

/** The line above the quest events: how to use the list, and how a stat check's odds work (src/config/quests.ts). */
const eventsIntro = (): string => {
  const atNeed = Math.round(STAT_ROLL_AT_NEED * 100)
  const perPoint = Math.round(STAT_ROLL_PER_POINT * 100)
  return (
    'Admins only: every stop a quest can make, and what each choice does. Each group opens with a click; type in the box to search them all; click a picture to see it big. ' +
    `A stat check passes ${atNeed}% of the time when the party's best has exactly the stat it needs, ${perPoint}% more or less for each point over or under, ` +
    `never below ${Math.round(STAT_ROLL_FLOOR * 100)}% or above ${Math.round(STAT_ROLL_CEILING * 100)}%.`
  )
}

/** The line above the bosses, with the HP numbers from src/config/enemies.ts and how towns unlock (see map/townUnlocks.ts). */
const bossesIntro = (): string => {
  return (
    'Each quest ends in a battle with its villain. ' +
    `A boss has ${BOSS_BASE_HP} HP plus ${BOSS_HP_PER_ADVENTURER} for each adventurer you bring, and grows with challenge rating like any enemy. ` +
    'Quest events that share a tag with the villain come up more often. ' +
    'Each locked town (a village or the port) has a quest on the board that names it: beat that quest\'s boss, in any order, and the town opens.'
  )
}
