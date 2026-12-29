/**
 * Words for garrison troops on the screens: a troop kind's name ("Guard",
 * "Riflemen"), a count of troops ("2 Guards, 1 Priest"), a short line on
 * what each kind is, and its battle numbers at a garrison level.
 */
import { TROOP_KINDS, type TroopCounts, type TroopKind } from '../../../config/troops'
import { TROOP_LOADOUTS } from '../../../config/troopStats'
import { troopNumbersText } from '../../../info/encyclopedia'

/** The plural of each kind's name. ("Rifleman" doesn't just add an "s".) */
const PLURALS: Record<TroopKind, string> = {
  rifleman: 'Riflemen',
  guard: 'Guards',
  mortarman: 'Mortarmen',
  priest: 'Priests',
  pirate: 'Pirate mercenaries',
}

/** What each kind of troop is, in a short line for the garrison panel. */
export const TROOP_BLURBS: Record<TroopKind, string> = {
  rifleman: 'Combat suit and musket. Shoots from afar, but can’t move and shoot in the same turn.',
  guard: 'Chain mail, lance and shield. The toughest troop, and parries blows.',
  mortarman: 'Combat suit and mortar. Hits hardest from far off, but can’t hit anyone close.',
  priest: 'Robe and holy mace. Knows Heal and Barrier to keep the others standing.',
  pirate: 'Shirtless, with a great hammer. Hits harder than any troop and has the most HP, but no armor, slow, and can’t parry.',
}

/** "Guard" for one, "Guards" for any other number. */
export const troopName = (kind: TroopKind, count: number): string => {
  return count === 1 ? TROOP_LOADOUTS[kind].name : PLURALS[kind]
}

/** Like "2 Guards, 1 Priest" (only the kinds there are), or "No troops". */
export const troopCountsText = (counts: TroopCounts): string => {
  const parts = TROOP_KINDS.filter((kind) => counts[kind] > 0).map((kind) => `${counts[kind]} ${troopName(kind, counts[kind])}`)
  return parts.length > 0 ? parts.join(', ') : 'No troops'
}

/** A troop's battle numbers at this garrison level, like "HP 22 · Attack 8 · Defense 4 · Move 6 · Range 3" (see the encyclopedia). */
export const troopStatsText = (kind: TroopKind, garrisonLevel: number): string => {
  return troopNumbersText(kind, garrisonLevel)
}
