/**
 * Bandit armor: the rough, mismatched outlaw gear the bandits (and the pirates on
 * deck in a boarding battle) are drawn in.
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
  // Pirates on deck (boarding battles), drawn like bandits, so they get looks of their own too.
  // The pirate deckhand: a blue and white striped shirt and a black bandana.
  'pirate-deck-rags': { name: 'Deckhand’s rags' },
  // The pirate rifleman: a long crimson coat with gold buttons, a bandolier, and a navy bandana.
  'pirate-gunner-coat': { name: 'Gunner’s coat' },
} satisfies Record<string, { name: string }>

/** The id of a bandit's armor, like 'bandit-jerkin'. */
export type BanditArmorId = keyof typeof BANDIT_ARMOR

/** Every bandit armor id. */
export const BANDIT_ARMOR_IDS = Object.keys(BANDIT_ARMOR) as BanditArmorId[]

/** True if the id is a bandit's armor (and so never a player's). */
export const isBanditArmor = (id: string): id is BanditArmorId => {
  return Object.hasOwn(BANDIT_ARMOR, id)
}
