/**
 * The Barracks gear picker: the rules behind it.
 *
 * In the Barracks you click an adventurer's weapon slot or armor slot. A small
 * picker opens that first asks for a kind of item (melee or ranged weapons;
 * light, medium, heavy or cloth armor), then lists every item of that kind.
 * Each item gets one offer: they're already wearing it, Equip (a free copy is
 * in the stash), or Buy and equip (none free, so buy one first). If the offer
 * can't be taken right now, it says why, like "Stats too low".
 *
 * Only items the armory sells are listed (GEAR_IDS), so bandit armor and troop
 * outfits never show up here. A row of tier buttons picks the tier (Copper up to
 * Red diamond, see gearTiers.ts), and the list shows every item in that tier.
 */
import type { GameState } from '../core/gameState'
import type { Adventurer } from '../heroes/adventurers'
import { GEAR_IDS, gearInfo, gearPrice, gearTier, itemsInTier, meetsNeeds, type EquipSlot, type GearId, type GearTierId } from './gear'
import type { Money } from '../economy/money'
import { countInStash } from './loadout'
import { GEAR_SECTIONS, gearSection } from './storeSections'
import { canAfford } from '../economy/wallet'

/** A kind of item the picker can show: the armory's weapon sections, and armor by weight. */
export type GearKind = 'melee' | 'ranged' | 'light' | 'medium' | 'heavy' | 'cloth'

/** One kind as the picker shows it: its id and the words on its button. */
export interface GearKindChoice {
  id: GearKind
  title: string
}

/** The weapon kinds, in the armory's order and with its titles ("Melee weapons", "Ranged weapons"). */
const WEAPON_KINDS: GearKindChoice[] = GEAR_SECTIONS.filter((section) => section.id !== 'armor').map((section) => ({
  id: section.id as GearKind,
  title: section.title,
}))

/** The armor kinds: light to heavy, then cloth (robes, vests and the combat suit, which have no weight). */
const ARMOR_KINDS: GearKindChoice[] = [
  { id: 'light', title: 'Light armor' },
  { id: 'medium', title: 'Medium armor' },
  { id: 'heavy', title: 'Heavy armor' },
  { id: 'cloth', title: 'Robes and cloth' },
]

/** The kinds to pick from for one slot, in the order the picker shows them. */
export const kindsForSlot = (slot: EquipSlot): GearKindChoice[] => {
  return slot === 'weapon' ? WEAPON_KINDS : ARMOR_KINDS
}

/** Which kind an item is: a weapon's armory section, or an armor's weight (cloth if it has none). */
export const gearKind = (id: GearId): GearKind => {
  const info = gearInfo(id)
  if (info.slot === 'armor') return info.weight ?? 'cloth'
  return gearSection(id) as GearKind
}

/** Every item of one kind in one tier (Copper if left out), in the armory's order. Clubs are only in Copper. */
export const gearOfKind = (kind: GearKind, tier: GearTierId = 'copper'): GearId[] => {
  return itemsInTier(GEAR_IDS.filter((id) => gearKind(id) === kind), tier)
}

/** The tier the picker opens on: the tier of what they wear in that slot, or Copper if it's empty. */
export const startingTier = (adventurer: Adventurer, slot: EquipSlot): GearTierId => {
  const worn = adventurer.gear[slot]
  return worn ? gearTier(worn) : 'copper'
}

/** The kind the picker opens on: the kind of what they wear in that slot, or the first kind if it's empty. */
export const startingKind = (adventurer: Adventurer, slot: EquipSlot): GearKind => {
  const worn = adventurer.gear[slot]
  return worn ? gearKind(worn) : kindsForSlot(slot)[0].id
}

/** What the picker offers for one item: already worn, Equip a free copy, or Buy and equip. */
export type SlotChoice = 'wearing' | 'equip' | 'buyAndEquip'

/** One item's row in the picker, from this adventurer's point of view. */
export interface SlotOffer {
  item: GearId
  choice: SlotChoice
  /** The item's price in copper (what Buy and equip costs), as Money: a high tier's price is a BigInt. */
  price: Money
  /** Free copies in the stash. */
  spare: number
  /** Why the button is greyed out, like "Stats too low", or null when it works. */
  reason: string | null
}

/** The picker's offer for one item (see SlotOffer). */
export const slotOffer = (state: GameState, adventurer: Adventurer, item: GearId): SlotOffer => {
  const spare = countInStash(state, item)
  const choice = choiceFor(adventurer, item, spare)
  return { item, choice, price: gearPrice(item), spare, reason: reasonAgainst(state, adventurer, item, choice) }
}

/** Wearing it already, a free copy to put on, or nothing free so it has to be bought. */
const choiceFor = (adventurer: Adventurer, item: GearId, spare: number): SlotChoice => {
  if (adventurer.gear[gearInfo(item).slot] === item) return 'wearing'
  return spare > 0 ? 'equip' : 'buyAndEquip'
}

/**
 * Why the offer can't be taken now, or null. These are the same checks the
 * rules make: equipGear refuses stats that are too low, and buyGear refuses
 * when you can't pay.
 */
const reasonAgainst = (state: GameState, adventurer: Adventurer, item: GearId, choice: SlotChoice): string | null => {
  if (choice === 'wearing') return null
  if (!meetsNeeds(adventurer, item)) return 'Stats too low'
  if (choice === 'buyAndEquip' && !canAfford(state, gearPrice(item))) return 'Not enough money'
  return null
}
