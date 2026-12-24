/**
 * Bandit armor: the rough, mismatched outlaw gear the bandits are drawn in.
 *
 * n asked that bandits never wear armor a player can own ("its too confusing"),
 * so each bandit kind has a look of its own here. It's only a picture: a bandit's
 * numbers are in src/config/enemies.ts, not in its armor. None of it is in the
 * gear list (src/gear/gearCatalog.ts), so the armory never sells it and no
 * adventurer can wear it.
 *
 * Each one needs two pictures, both drawn by scripts:
 * - a still picture, public/art/bandit-armor/<id>.svg (scripts/draw-armor-art.mjs), and
 * - a sprite layer, scripts/sprites/armor/<id>.mjs (scripts/draw-sprite-sheets.mjs).
 * The names are first guesses.
 */
export const BANDIT_ARMOR = {
  // The plain bandit: a patched leather jerkin and a red bandana mask.
  'bandit-jerkin': { name: 'Ragged jerkin' },
  // The bandit archer: a ragged moss-green hood and wrap, with a scarf over the face.
  'bandit-scout-wrap': { name: "Hooded scout's wrap" },
  // The bandit brute: rusty scrap mail with a fur collar and a dented pot helm.
  'bandit-scrap-mail': { name: 'Scrap mail' },
  // The bandit musketeer: the old combat suit (dark, with a teal visor slit), now bandits only.
  'bandit-shadow-suit': { name: 'Shadow suit' },
} satisfies Record<string, { name: string }>

/** The id of a bandit's armor, like 'bandit-jerkin'. */
export type BanditArmorId = keyof typeof BANDIT_ARMOR

/** Every bandit armor id. */
export const BANDIT_ARMOR_IDS = Object.keys(BANDIT_ARMOR) as BanditArmorId[]

/** True if the id is a bandit's armor (and so never a player's). */
export function isBanditArmor(id: string): id is BanditArmorId {
  return Object.hasOwn(BANDIT_ARMOR, id)
}
