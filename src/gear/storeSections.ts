/**
 * How the stores group what they sell.
 *
 * The armory has three gear sections (melee weapons, ranged weapons, armor).
 * The magic academy sells spells and the temple sells miracles. Each screen
 * just asks for its part here.
 */
import { SPELL_IDS, SPELLS, type SpellId, type SpellInfo } from '../battle/spells'
import { GEAR_IDS, gearInfo, type GearId } from './gear'

export type GearSection = 'melee' | 'ranged' | 'armor'

/** The armory's gear sections, in the order the screen shows them, with their titles. */
export const GEAR_SECTIONS: { id: GearSection; title: string }[] = [
  { id: 'melee', title: 'Melee weapons' },
  { id: 'ranged', title: 'Ranged weapons' },
  { id: 'armor', title: 'Armor' },
]

/** Armor goes under armor. A weapon that hits from further than next to you is ranged; the rest are melee. */
export function gearSection(id: GearId): GearSection {
  const info = gearInfo(id)
  if (info.slot === 'armor') return 'armor'
  return (info.range ?? 1) > 1 ? 'ranged' : 'melee'
}

/** The items in one section, in the armory's order. */
export function gearInSection(section: GearSection): GearId[] {
  return GEAR_IDS.filter((id) => gearSection(id) === section)
}

/** Spells (the magic academy sells them) or miracles (the temple sells them). */
export function spellsOfSchool(school: SpellInfo['school']): SpellId[] {
  return SPELL_IDS.filter((spell) => SPELLS[spell].school === school)
}
