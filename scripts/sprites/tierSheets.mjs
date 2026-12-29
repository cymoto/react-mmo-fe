/**
 * The sprite sheets drawn once per gear tier, as layout.json lists them.
 *
 * Copper gear uses its plain sheet (weapons/<id>.png, hero-armor/<id>.png). Every tier
 * above Copper has a sheet of its own in a tiers/ folder beside it, named <id>@<tier>,
 * like weapons/tiers/dagger@sapphire.png (see scripts/tier-art/tierPalette.mjs).
 * layout.json lists which: `tiers` (the tiers above Copper), `tieredWeapons` and
 * `tieredHeroArmor` (the items drawn in every one of them).
 *
 * The templates (scripts/sprite-templates/sheetTemplates.mjs) and the custom sheet
 * check (scripts/custom-sprites/checkSheet.mjs) use this list, so a new tier or a new
 * tiered item gets a template and can be drawn by hand with no other change.
 */
import { tierFolder, tieredName } from '../tier-art/tierPalette.mjs'

/** Each tiered layout list, and the folder its sheets go in. */
const TIERED_LISTS = [
  { list: 'tieredWeapons', folder: 'weapons' },
  { list: 'tieredHeroArmor', folder: 'hero-armor' },
]

/**
 * Every tier sheet the layout has, as { folder, base, tier, id, path }: like
 * { folder: 'weapons', base: 'dagger', tier: 'sapphire', id: 'dagger@sapphire',
 * path: 'weapons/tiers/dagger@sapphire.png' } (path is inside public/art/sprites/).
 * An older layout with no tiers has none.
 */
export const tierSheets = (layout) => {
  return TIERED_LISTS.flatMap(({ list, folder }) =>
    (layout[list] ?? []).flatMap((base) => (layout.tiers ?? []).map((tier) => tierSheet(folder, base, tier))),
  )
}

/** One item's sheet in one tier. */
const tierSheet = (folder, base, tier) => {
  const id = tieredName(base, tier)
  return { folder, base, tier, id, path: `${folder}/${tierFolder(tier)}/${id}.png` }
}
