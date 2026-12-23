/**
 * The encyclopedia: every weapon, armor, spell, miracle, garrison troop and enemy kind, with
 * what it does, as plain lines of text for the Info tab.
 *
 * It's built straight from the config files (src/config/), so changing a
 * number there changes what the Info tab says too.
 *
 * This file puts the sections together; each kind of entry is written in its own file:
 *   gearEntries.ts    weapons and armor
 *   spellEntries.ts   spells and miracles
 *   troopEntries.ts   garrison troops (and a troop's battle numbers as one line)
 *   enemyEntries.ts   enemy kinds (and what challenge rating does to them)
 *   infoEntry.ts      what an entry is, and wording they share
 */
import { ENEMIES } from '../config/enemies'
import { TROOP_KINDS } from '../config/troops'
import { gearInSection, spellsOfSchool } from '../gear/storeSections'
import { challengeRatingIntro, enemyEntry } from './enemyEntries'
import { gearEntry } from './gearEntries'
import type { InfoEntry } from './infoEntry'
import { spellEntry } from './spellEntries'
import { troopEntry } from './troopEntries'

// The screens import these from here, so they stay available under this file's name.
export type { InfoEntry } from './infoEntry'
export { troopEntryId, troopNumbersText } from './troopEntries'

export interface InfoSection {
  id: 'melee' | 'ranged' | 'secondary' | 'armor' | 'spells' | 'miracles' | 'troops' | 'enemies'
  title: string
  /** What kind of picture the entries have, so the screen knows where to find it. */
  art: 'gear' | 'spell' | 'troop' | 'enemy'
  entries: InfoEntry[]
  /** A line under the heading that explains the whole section, or left out. */
  intro?: string
}

/** Every section of the Info tab, in order. */
export function infoSections(): InfoSection[] {
  return [
    { id: 'melee', title: 'Melee weapons', art: 'gear', entries: gearInSection('melee').map(gearEntry) },
    { id: 'ranged', title: 'Ranged weapons', art: 'gear', entries: gearInSection('ranged').map(gearEntry) },
    { id: 'secondary', title: 'Secondary weapons', art: 'gear', entries: gearInSection('secondary').map(gearEntry) },
    { id: 'armor', title: 'Armor', art: 'gear', entries: gearInSection('armor').map(gearEntry) },
    { id: 'spells', title: 'Spells', art: 'spell', entries: spellsOfSchool('spell').map(spellEntry) },
    { id: 'miracles', title: 'Miracles', art: 'spell', entries: spellsOfSchool('miracle').map(spellEntry) },
    {
      id: 'troops',
      title: 'Garrison troops',
      art: 'troop',
      intro: 'Hired at a village’s garrison. They guard the village and ride with its convoys, and you lead them when raiders attack.',
      entries: TROOP_KINDS.map(troopEntry),
    },
    {
      id: 'enemies',
      title: 'Enemies',
      art: 'enemy',
      intro: challengeRatingIntro(),
      entries: Object.entries(ENEMIES).map(([kind, stats]) => enemyEntry(kind, stats)),
    },
  ]
}
