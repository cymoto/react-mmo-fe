/**
 * Armor config: every suit of armor and robe the armory sells, with all its numbers.
 * Change a number here and the whole game picks it up.
 *
 * - Light, medium and heavy armor take their needs and Agility cost from
 *   ARMOR_WEIGHTS. Cloth (robes, vests, the combat suit) has no weight.
 * - price is in copper: the base number in priced(...), times PRICE_SCALE (5, see economy.ts). bonus.armor adds to Toughness's cut to physical damage.
 * - statBonus raises a stat while it's worn, like { faith: 2 }.
 *
 * A new armor also needs a picture: add it to scripts/draw-armor-art.mjs.
 */
import type { ArmorWeight, GearInfo } from '../gear/gear'
import type { StatName } from '../heroes/stats'
import { priced } from './economy'

/** What each armor weight needs and how much Agility it takes away while worn. */
export const ARMOR_WEIGHTS: Record<ArmorWeight, { needs: Partial<Record<StatName, number>>; agilityCost: number }> = {
  light: { needs: { toughness: 2, strength: 2 }, agilityCost: 1 },
  medium: { needs: { toughness: 4, strength: 4 }, agilityCost: 3 },
  heavy: { needs: { toughness: 6, strength: 6 }, agilityCost: 5 },
}

/** A suit of light, medium or heavy armor: its needs come from its weight. */
const armorOfWeight = (name: string, weight: ArmorWeight, basePrice: number, armor: number): GearInfo => {
  return { name, slot: 'armor', price: priced(basePrice), needs: ARMOR_WEIGHTS[weight].needs, bonus: { armor }, weight }
}

/** Robes and suits: cloth that raises one stat by 2 and needs a little of it. */
const clothThatRaises = (name: string, stat: StatName, basePrice: number): GearInfo => {
  return { name, slot: 'armor', price: priced(basePrice), needs: { [stat]: 2 }, bonus: { armor: 1 }, statBonus: { [stat]: 2 } }
}

/** Every armor, by id. */
export const ARMOR = {
  // Cloth armor
  'padded-vest': { name: 'Padded vest', slot: 'armor', price: priced(500), needs: {}, bonus: { armor: 1 } },
  'mage-robe': { name: 'Mage robe', slot: 'armor', price: priced(3_000), needs: { wisdom: 3 }, bonus: { armor: 1, spellPower: 2 } },
  'cleric-robes': clothThatRaises('Cleric robes', 'faith', 3_000),
  'scholar-robes': clothThatRaises('Scholar robes', 'intelligence', 3_000),
  'combat-suit': clothThatRaises('Combat suit', 'agility', 3_000),
  // Light, medium and heavy armor
  'leather-armor': armorOfWeight('Leather armor', 'light', 2_500, 2),
  'chain-mail': armorOfWeight('Chain mail', 'medium', 6_000, 4),
  'plate-armor': armorOfWeight('Plate armor', 'heavy', 15_000, 7),
} satisfies Record<string, GearInfo>
