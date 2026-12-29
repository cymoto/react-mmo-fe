/**
 * How the stores group what they sell.
 *
 * The armory has three gear sections (melee weapons, ranged weapons, armor).
 * The magic academy sells spells and the temple sells miracles. Each screen
 * just asks for its part here.
 */
import { SPELL_IDS, SPELLS, type SpellId, type SpellInfo } from '../battle/magic/spells'
import { GEAR_IDS, gearInfo, type BaseGearId, type GearId, type GearInfo } from './gear'

export type GearSection = 'melee' | 'ranged' | 'armor'

/** The armory's gear sections, in the order the screen shows them, with their titles. */
export const GEAR_SECTIONS: { id: GearSection; title: string }[] = [
  { id: 'melee', title: 'Melee weapons' },
  { id: 'ranged', title: 'Ranged weapons' },
  { id: 'armor', title: 'Armor' },
]

/** Armor has its own section. A weapon that hits from further than next to you is ranged; the rest are melee. */
export const gearSection = (id: GearId): GearSection => {
  const info = gearInfo(id)
  if (info.slot === 'armor') return 'armor'
  return hitsFromAfar(info) ? 'ranged' : 'melee'
}

/** True for a weapon that reaches further than the next tile (a range of 1 is next to you). */
const hitsFromAfar = (info: GearInfo): boolean => {
  return (info.range ?? 1) > 1
}

/** The items in one section (by plain id, the Copper tier), in the armory's order. */
export const gearInSection = (section: GearSection): BaseGearId[] => {
  return GEAR_IDS.filter((id) => gearSection(id) === section)
}

/** Spells (the magic academy sells them) or miracles (the temple sells them). */
export const spellsOfSchool = (school: SpellInfo['school']): SpellId[] => {
  return SPELL_IDS.filter((spell) => SPELLS[spell].school === school)
}
