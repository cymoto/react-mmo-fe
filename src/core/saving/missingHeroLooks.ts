/**
 * Giving heroes in a save a look when theirs is missing or broken.
 *
 * Every hero (on the roster or waiting at the inn) has a look: face, skin, hair
 * style and hair color (see heroes/heroLook.ts). Saves from before version 32 have
 * none, and a hand-edited or half-broken save could hold one that makes no sense
 * (an unknown color, or a hair style for the other gender). Both get a random look.
 *
 * "Random" here still has to be the same every time, or a hero would change
 * face each time the game loads. So the dice are seeded from the hero
 * themselves (a number made from their id and name), not from the game's seed.
 *
 * It runs in the version 32 upgrade and again on every save as it's read (see
 * saveFormat.ts). A valid look is always kept exactly as it was.
 */
import { SeededDice } from '../random'
import { isHeroLook, rollHeroLook } from '../../heroes/heroLook'
import { eachRecord, isRecord, type SaveData } from './saveData'

/** The save with every hero and recruit given a valid look. Anything that isn't a plain object passes through. */
export function withEveryHeroLook(data: unknown): unknown {
  if (!isRecord(data)) return data
  return {
    ...data,
    adventurers: eachRecord(data.adventurers, withValidLook),
    recruits: eachRecord(data.recruits, withValidLook),
  }
}

/** One saved hero with their look kept if it's valid, or a look rolled from the hero's own seed if not. */
function withValidLook(hero: SaveData): SaveData {
  if (isHeroLook(hero.look)) return hero
  return { ...hero, look: rollHeroLook(new SeededDice(lookSeedFor(hero))) }
}

/**
 * A fixed number made from a hero's id and name, so the same hero always rolls the same look.
 * It's the FNV-1a hash: start from a set number, then for each letter mix the letter in (^, XOR)
 * and multiply by a set prime. Math.imul multiplies like 32-bit whole numbers do.
 */
function lookSeedFor(hero: SaveData): number {
  const text = `${String(hero.id)}|${String(hero.name)}`
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193)
  }
  return hash >>> 0
}
