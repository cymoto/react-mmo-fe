/**
 * Troop outfits: clothes only a garrison troop wears, drawn over the hero body
 * the way armor is, but never sold and never worn by a player.
 *
 * The pirate mercenary fights shirtless (n: "a buff shirtless guy who uses big
 * hammer"), so it wears no armor from the armory at all. Its look still has to
 * be drawn, though: a bandana, an eyepatch, a sash, striped trousers and boots.
 * That look lives here, kept apart from the armory like the bandits' armor
 * (src/config/banditArmor.ts): none of it is in the gear list
 * (src/gear/gearCatalog.ts), so the armory never sells it, and as far as the
 * battle rules go a troop in an outfit wears no armor (see troopGearArmor in
 * src/battle/garrison/troops.ts).
 *
 * Each one needs two pictures, both drawn by scripts:
 * - a still picture, public/art/troop-outfits/<id>.svg (scripts/draw-armor-art.mjs), and
 * - a sprite layer, scripts/sprites/armor/<id>.mjs (scripts/draw-sprite-sheets.mjs).
 * The name is a first guess.
 */
export const TROOP_OUTFITS = {
  // The pirate mercenary: bare tanned chest and arms, red bandana, eyepatch, sash belt, baggy striped trousers, boots.
  'pirate-garb': { name: 'Pirate’s garb' },
} satisfies Record<string, { name: string }>

/** The id of a troop outfit, like 'pirate-garb'. */
export type TroopOutfitId = keyof typeof TROOP_OUTFITS

/** Every troop outfit id. */
export const TROOP_OUTFIT_IDS = Object.keys(TROOP_OUTFITS) as TroopOutfitId[]

/** True if the id is a troop outfit (and so never a player's armor). */
export const isTroopOutfit = (id: string): id is TroopOutfitId => {
  return Object.hasOwn(TROOP_OUTFITS, id)
}
