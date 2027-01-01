/**
 * Encyclopedia entries for the gear tiers (every weapon and armor comes in tiers, the same as
 * money's, from Copper up to Red diamond) and the amulets (the third gear slot). Every number
 * comes from src/config/gearTiers.ts and src/config/amulets.ts; the rules are in
 * src/gear/gearTiers.ts and src/gear/amulets.ts.
 */
import { COPPER_ONLY_WORD, GEAR_TIER_BONUS_STEP, GEAR_TIER_NEEDS_STEP } from '../config/gearTiers'
import { AMULET_TIERS, amuletPoints, amuletPrice } from '../gear/amulets'
import { GEAR_TIER_IDS, tierLabel, type GearTierId } from '../gear/gearTiers'
import { GEAR_IDS, gearInfo } from '../gear/gear'
import { MONEY_STEP } from '../config/money'
import { formatMoney } from '../economy/money'
import { priceFact, type InfoEntry } from './infoEntry'

/** The two entries: the tiers, then amulets. */
export const gearTierEntries = (): InfoEntry[] => {
  return [tiersEntry(), amuletsEntry()]
}

/** The first tier and the last, by name: "Copper", "Red diamond". */
const firstAndLast = (tiers: readonly GearTierId[]): { first: string; last: string } => {
  return { first: tierLabel(tiers[0]), last: tierLabel(tiers[tiers.length - 1]) }
}

/** The weapons that only come in the first tier (the wooden club), by name. */
const firstTierOnlyNames = (): string => {
  return GEAR_IDS.filter((id) => id.includes(COPPER_ONLY_WORD))
    .map((id) => gearInfo(id).name)
    .join(', ')
}

/** How the tiers of weapons and armor work. */
const tiersEntry = (): InfoEntry => {
  const { first, last } = firstAndLast(GEAR_TIER_IDS)
  const onlyFirst = firstTierOnlyNames()
  const plate = gearInfo('plate-armor')
  return {
    id: 'gear-tiers',
    name: 'Gear tiers',
    facts: [
      `The weapons and armor above are the ${first} tier. Each also comes in ${GEAR_TIER_IDS.length - 1} better tiers, the same as money’s, up to ${last}${onlyFirst ? ` (all but the ${onlyFirst})` : ''}`,
      `Each tier up adds ${GEAR_TIER_BONUS_STEP} to every number in its bonus (attack, armor, spell power, miracle power) and ${GEAR_TIER_NEEDS_STEP} to every stat it needs (gear that needs nothing still needs nothing)`,
      `A tier costs the ${first} price counted in its own money, so ${MONEY_STEP} times the tier below: ${plate.name} is ${formatMoney(plate.price)} at ${first} and ${formatMoney(BigInt(plate.price) * BigInt(MONEY_STEP))} at ${tierLabel(GEAR_TIER_IDS[1])}`,
    ],
  }
}

/** The amulet slot: points you spread, tiers and prices. */
const amuletsEntry = (): InfoEntry => {
  const { first, last } = firstAndLast(AMULET_TIERS)
  return {
    id: 'gear-amulets',
    name: 'Amulets',
    facts: [
      'Every hero can wear one amulet, bought at the Armory and put on in the Barracks',
      `It gives stat points that you spread over any stats, and can spread again later for free: ${amuletPoints(AMULET_TIERS[0])} for ${first}, 1 more each tier up, ${amuletPoints(AMULET_TIERS[AMULET_TIERS.length - 1])} for ${last}`,
      'The points count everywhere stats do (what gear needs, battle stats, HP, MP, Divinity), but not for learning spells and miracles',
      `${priceFact(amuletPrice(AMULET_TIERS[0]))} for ${first}, the same count of each tier’s own money above it (${formatMoney(amuletPrice(AMULET_TIERS[1]))} for ${tierLabel(AMULET_TIERS[1])})`,
    ],
  }
}
