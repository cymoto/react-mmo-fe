/**
 * Version 37 to 38: amulets arrived (see gear/amulets.ts). Every hero on the roster and
 * every recruit waiting at the inn gets an amulet slot, set to null (no amulet yet), and
 * the save gets an empty bag of spare amulets (amuletStash). A hero that somehow wears an
 * amulet already keeps it, and a bag that's already there is kept.
 *
 * Like every upgrade, this must keep doing exactly the same thing forever.
 */
import { eachRecord, isRecord, type SaveData } from '../saveData'

/** A version 37 save with an empty amulet slot on every hero and an empty amulet stash. */
export const upgradeToVersion38 = (data: SaveData): SaveData => {
  return {
    ...data,
    adventurers: eachRecord(data.adventurers, withAmuletSlot),
    recruits: eachRecord(data.recruits, withAmuletSlot),
    amuletStash: Array.isArray(data.amuletStash) ? data.amuletStash : [],
    version: 38,
  }
}

/** One saved hero with `gear.amulet: null`, unless their gear has an amulet field already (or isn't there at all). */
const withAmuletSlot = (hero: SaveData): SaveData => {
  if (!isRecord(hero.gear) || 'amulet' in hero.gear) return hero
  return { ...hero, gear: { ...hero.gear, amulet: null } }
}
