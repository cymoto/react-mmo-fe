/**
 * Save upgrade for version 32: hero looks (see ../saveUpgrades.ts for how the
 * steps run, one version at a time).
 */
import type { SaveData } from '../saveData'
import { withEveryHeroLook } from '../missingHeroLooks'

/**
 * Version 32 gave every hero a look: a face (man or woman), a skin tone, a hair
 * style and a hair color. Heroes on the roster and recruits at the inn get a random
 * look, rolled from dice seeded by the hero themselves, so loading the same save
 * twice gives the same faces (see ../missingHeroLooks.ts).
 *
 * Saved battles are left as they were: a battle unit's look is optional, and a hero
 * unit saved without one is simply drawn without it until the next battle.
 * (Quests and fights only keep heroes' ids, not copies of them, so nothing else needs a look.)
 */
export function upgradeToVersion32(data: SaveData): SaveData {
  return { ...(withEveryHeroLook(data) as SaveData), version: 32 }
}
