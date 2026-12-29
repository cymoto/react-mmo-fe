/**
 * Draws the armor pictures (public/art/gear/<armor id>.svg) as chibi anime
 * figures: a big helmet or hood on a small body, 72 x 84 pixels. It also draws
 * the bandits' own armor (public/art/bandit-armor/<id>.svg), which no player can own,
 * and the outfits only troops wear (public/art/troop-outfits/<id>.svg), like the pirate's garb.
 * Run it with:  node scripts/draw-armor-art.mjs
 * (Weapons are drawn by scripts/draw-weapon-art.mjs, and spells by
 * scripts/draw-gear-art.mjs. The canvas and shading are in scripts/pixel-canvas.mjs.)
 *
 * How it works:
 * - A Canvas is a grid of pixels. Each part of the figure (a helmet dome, an
 *   arm, a boot) is a shape (ellipse, polygon or thick line) painted onto it.
 * - Each part is shaded on its own: light comes from the top left, so the
 *   top-left of a part is lighter and the bottom-right is darker, and its edge
 *   gets a darker line. That's what makes the parts read as separate pieces.
 * - At the end, a dark outline goes around the whole figure.
 * - Helmets hide the face. Hoods are dark inside with two glinting anime
 *   eyes, so no face (and no gender) shows.
 *
 * The bodies are in scripts/armor-art/bodies.mjs, the helmets and hoods in
 * heads.mjs, and the small helpers they share in details.mjs.
 *
 * Tiers: every armor the armory sells comes in 19 tiers (Copper up to Red
 * diamond), and each tier gets its own picture. The armor isn't recoloured:
 * only its metal rims (or, for cloth, its trim, buckles and clasps) take the
 * tier's colour, and gem tiers get small gems set in (scripts/armor-art/tierLooks.mjs,
 * colours from scripts/tier-art/tierPalette.mjs). Copper keeps the plain file name,
 * public/art/gear/<id>.svg; the other tiers go in public/art/gear/tiers/<id>@<tier>.svg.
 * Bandit armor and troop outfits are never sold, so they have one picture each.
 *
 * To change a picture, change its shapes or colours there (or an armor's
 * colours below) and run the script again.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Canvas, material } from './pixel-canvas.mjs'
import { drawJerkinBody, drawPirateBody, drawPlateBody, drawRobeBody, drawSuitBody, drawTightSuitBody, drawWrapBody } from './armor-art/bodies.mjs'
import { ringPattern } from './armor-art/details.mjs'
import { drawBandanaHead, drawChainHelm, drawHood, drawLeatherHelm, drawPirateHead, drawPlateHelm, drawPotHelmAndFur, drawRaggedHood, drawSnugHood } from './armor-art/heads.mjs'
import { chainTier, combatSuitTier, leatherTier, paddedTier, plateTier, robeTier } from './armor-art/tierLooks.mjs'
import { TIER_IDS, tierFolder, tieredName } from './tier-art/tierPalette.mjs'

const ART_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'art')
// Player armor goes in gear/ (the armory shows it); bandit armor, which is never sold, in bandit-armor/.
const OUT_DIR = join(ART_DIR, 'gear')
const BANDIT_OUT_DIR = join(ART_DIR, 'bandit-armor')
const TROOP_OUTFIT_OUT_DIR = join(ART_DIR, 'troop-outfits')
const WIDTH = 72
const HEIGHT = 84

// ---------------------------------------------------------------------------
// The eight armors, and the bandits' own
// ---------------------------------------------------------------------------

/** The colours one armor uses. */
const look = (main, trim, { eyes = '#e8f4ff', gem = '#5eead4', steel = main } = {}) => {
  return { main: material(main), trim: material(trim), steel: material(steel), eyes, gem }
}

// Each sold armor's `tier` says which of its parts take the tier's colour (scripts/armor-art/tierLooks.mjs).
const ARMOR = {
  'padded-vest': { body: drawSuitBody, head: drawHood, look: look('#d8c8a4', '#7a5a3a', { gem: '#b07646' }), tier: paddedTier },
  'mage-robe': { body: drawRobeBody, head: drawHood, look: look('#5a48b0', '#e2b848', { eyes: '#f8d848', gem: '#c084fc' }), tier: robeTier },
  'cleric-robes': { body: drawRobeBody, head: drawHood, look: look('#e8ebf3', '#e2b848', { eyes: '#7dd3fc', gem: '#60a5fa' }), tier: robeTier },
  'scholar-robes': { body: drawRobeBody, head: drawHood, look: look('#8a6a48', '#5eead4', { eyes: '#5eead4' }), tier: robeTier },
  // n: "the combat suit for players make it tight fitting brown but with a hood".
  'combat-suit': { body: drawTightSuitBody, head: drawSnugHood, look: look('#7a5234', '#4a3020'), tier: combatSuitTier },
  'leather-armor': { body: drawSuitBody, head: drawLeatherHelm, look: look('#a86a3c', '#5a3620', { gem: '#e2b848' }), tier: leatherTier },
  'chain-mail': { body: drawSuitBody, head: drawChainHelm, look: look('#aab2c4', '#6a7080', { steel: '#cfd5e2', gem: '#60a5fa' }), tier: chainTier },
  'plate-armor': { body: drawPlateBody, head: drawPlateHelm, look: look('#eef0f6', '#e2b848', { eyes: '#7dd3fc', gem: '#4a78c8' }), tier: plateTier },
}

/**
 * The bandits' own armor (src/config/banditArmor.ts): rough, mismatched outlaw gear
 * that no player armor looks like, so bandits are never mistaken for heroes.
 */
const BANDIT_ARMOR = {
  // The bandana is red cloth, not the jerkin's leather (the same red as its sprite layer).
  'bandit-jerkin': {
    body: drawJerkinBody,
    head: (canvas, l) => drawBandanaHead(canvas, { ...l, main: material('#b83a32'), trim: material('#8a2a24') }),
    look: look('#8a5a32', '#3a2a20', { eyes: '#f0e0b0' }),
  },
  'bandit-scout-wrap': { body: drawWrapBody, head: drawRaggedHood, look: look('#4f6b3a', '#a89470', { eyes: '#e8f0a0', gem: '#8a6a48' }) },
  'bandit-scrap-mail': {
    body: drawSuitBody,
    head: drawPotHelmAndFur,
    look: look('#9a6a4a', '#6a5040', { steel: '#6a6a72', eyes: '#f08a5a', gem: '#b05a3a' }),
    rings: true,
  },
  // The old combat suit picture: dark, with teal seams and a glowing teal visor slit.
  'bandit-shadow-suit': {
    body: drawSuitBody,
    head: (canvas, l) => drawHood(canvas, l, { visor: true }),
    look: look('#363d4a', '#5eead4'),
  },
  // Pirates on deck (boarding battles): a deckhand's striped shirt under a black bandana,
  // and a rifleman's crimson coat with gold trim under a navy bandana (the same colours as their sprite layers).
  'pirate-deck-rags': {
    body: drawJerkinBody,
    head: (canvas, l) => drawBandanaHead(canvas, { ...l, main: material('#26262e'), trim: material('#1a1a20') }),
    look: look('#e8e2d2', '#2f4f86', { eyes: '#f0e0b0' }),
  },
  'pirate-gunner-coat': {
    body: drawSuitBody,
    head: (canvas, l) => drawBandanaHead(canvas, { ...l, main: material('#24345a'), trim: material('#1a2440') }),
    look: look('#8e2430', '#e2b848', { eyes: '#f0e0b0' }),
  },
}

/**
 * The outfits only garrison troops wear (src/config/troopOutfits.ts), never sold either.
 * The pirate's look: main is its tanned skin, trim its crimson sash (the same colours as its sprite layer).
 */
const TROOP_OUTFITS = {
  'pirate-garb': { body: drawPirateBody, head: drawPirateHead, look: look('#c8875a', '#8e1f33') },
}

/** Draws one armor: body, then head, then the outline around it all. `rings` turns its mail into rings. */
const drawArmor = ({ body, head, look, rings = false }) => {
  const canvas = new Canvas(WIDTH, HEIGHT)
  body(canvas, look)
  if (rings) ringPattern(canvas, 14, 44, 58, 82, look.main.shade)
  head(canvas, look)
  canvas.outline()
  return canvas.toSvg()
}

/** Writes each armor's picture into a folder (for armor with no tiers: bandits and troops). */
const drawAll = (armors, folder) => {
  mkdirSync(folder, { recursive: true })
  for (const [id, armor] of Object.entries(armors)) writeFileSync(join(folder, `${id}.svg`), drawArmor(armor))
}

/** The file one tier of an armor goes in: gear/<id>.svg for Copper, gear/tiers/<id>@<tier>.svg otherwise. */
const tierFile = (id, tier) => {
  return join(OUT_DIR, tierFolder(tier), `${tieredName(id, tier)}.svg`)
}

/** Writes every tier's picture of every sold armor, each with its tier's parts (see tierLooks.mjs). */
const drawAllTiers = (armors) => {
  mkdirSync(join(OUT_DIR, tierFolder('bronze')), { recursive: true })
  for (const [id, armor] of Object.entries(armors)) {
    for (const tier of TIER_IDS) writeFileSync(tierFile(id, tier), drawArmor({ ...armor, look: armor.tier(armor.look, tier) }))
  }
}

drawAllTiers(ARMOR)
drawAll(BANDIT_ARMOR, BANDIT_OUT_DIR)
drawAll(TROOP_OUTFITS, TROOP_OUTFIT_OUT_DIR)
console.log('Drew', Object.keys(ARMOR).length, 'armor in', TIER_IDS.length, 'tiers,', Object.keys(BANDIT_ARMOR).length, 'bandit armor and', Object.keys(TROOP_OUTFITS).length, 'troop outfit pictures at', `${WIDTH} x ${HEIGHT}.`)
