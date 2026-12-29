/**
 * Version 38 to 39: items arrived (see items/items.ts). Every hero on the roster and every
 * recruit waiting at the inn gets an empty bag of items (items: {}), and the save gets an
 * empty item stash (itemStash: {}, the Bazaar's items nobody carries yet). A hero who somehow
 * carries items already keeps them, and a stash that's already there is kept.
 *
 * Before items, a boarding battle's riflemen carried a plain count of potions (potions: 2).
 * In a boarding battle saved mid-fight, each unit's count becomes potions in its items
 * ({ potion: 2 }), so a rifleman still has what they carried. (None left gives an empty bag.)
 *
 * Like every upgrade, this must keep doing exactly the same thing forever.
 */
import { eachRecord, isRecord, type SaveData } from '../saveData'

/** A version 38 save with an empty bag of items on every hero, an empty item stash, and boarding potions as items. */
export const upgradeToVersion39 = (data: SaveData): SaveData => {
  return {
    ...data,
    adventurers: eachRecord(data.adventurers, withItemBag),
    recruits: eachRecord(data.recruits, withItemBag),
    itemStash: isRecord(data.itemStash) ? data.itemStash : {},
    port: withBoardingPotionsAsItems(data.port),
    version: 39,
  }
}

/** One saved hero with `items: {}`, unless they have items already. */
const withItemBag = (hero: SaveData): SaveData => {
  return isRecord(hero.items) ? hero : { ...hero, items: {} }
}

/** The saved port with every naval fight's boarding battle's potions turned into items. Anything odd stays as it was. */
const withBoardingPotionsAsItems = (port: unknown): unknown => {
  if (!isRecord(port)) return port
  return { ...port, fights: eachRecord(port.fights, withDeckPotionsAsItems) }
}

/** One saved naval fight, with the units on its boarding battle's deck (if one is on) carrying their potions as items. */
const withDeckPotionsAsItems = (fight: SaveData): SaveData => {
  const battle = fight.battle
  const boarding = isRecord(battle) ? battle.boarding : null
  const deck = isRecord(boarding) ? boarding.battle : null
  if (!isRecord(battle) || !isRecord(boarding) || !isRecord(deck)) return fight
  const newDeck = { ...deck, units: eachRecord(deck.units, potionsAsItems) }
  return { ...fight, battle: { ...battle, boarding: { ...boarding, battle: newDeck } } }
}

/** One saved unit: a `potions` count becomes `items: { potion: count }` (an empty bag for none). Units without it stay the same. */
const potionsAsItems = (unit: SaveData): SaveData => {
  if (typeof unit.potions !== 'number') return unit
  const { potions, ...rest } = unit
  return { ...rest, items: potions > 0 ? { potion: potions } : {} }
}
