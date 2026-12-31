/**
 * Penelope's battle sheet (unique/penelope-battle.png), used only on the battle board and in fight
 * cards. n: a HUGE spiked club, about twice her height, so her frames are much bigger than a
 * hero's: 4 frames of 176 x 176 across (FRAME below), one row per animation (ROWS below), facing
 * right. She stands in the bottom middle of each frame exactly where a hero stands in theirs (her
 * hero frame starts OFFSET pixels in, so her feet are on y = 173, three pixels above the bottom
 * like the heroes'), and the rest of the frame is room for the club. The game draws a 176-pixel
 * frame 176 / 48 times bigger than a hero's and stands it on the same spot (bottom middle), so her
 * pixels are the same size as everyone else's and the club pokes out over the tiles round hers.
 * src/config/uniqueHeroes.ts names this sheet as her `battleSheet`, with "smash" as her attack row.
 *
 * The rows:
 * - idle: she breathes with the club on her shoulder, its spiked head high up behind her.
 * - walk: the heroes' steps, the club on her shoulder.
 * - smash: her attack, the windup smash (played over the Great Hammer's beats, see
 *   src/config/hammerSmash.ts): she hauls the club up behind her, holds it cocked over her head,
 *   whips it over and slams it down in front of her.
 * - bodyguard: the club planted upright behind her, her front arm thrown out, palm open, to keep
 *   the hit off the one she guards (frames 2 to 4 hold still, so it can loop).
 * - cast: the club planted behind her, her front hand raised like a hero casting.
 * Her parts are the same as her standing sheet's (parts/penelopeParts.mjs), only the club is
 * bigger (BATTLE_CLUB in parts/penelopeLook.mjs).
 *
 * scripts/draw-sprite-sheets.mjs finds this file by itself: a unique module that exports its own
 * `frame` and `rows` is a battle sheet, drawn at that size with those rows, and listed in
 * layout.json under battleSheets.
 */
import { FRAME as HERO_FRAME } from '../frame.mjs'
import { drawPenelope, shifted } from './parts/penelopeParts.mjs'
import { BATTLE_CLUB } from './parts/penelopeLook.mjs'
import { BATTLE_ROWS } from './parts/penelopePoses.mjs'

export const id = 'penelope-battle'

/** Every frame is this many pixels wide and tall (a hero's is 48): room for a club twice her height. */
export const frame = 176

/** Where her own hero frame sits inside the big one: in the middle across, at the bottom. */
const OFFSET = [(frame - HERO_FRAME) / 2, frame - HERO_FRAME]

/** Her rows and their poses (see parts/penelopePoses.mjs). */
export const rows = BATTLE_ROWS

/** One frame of her, drawn in hero coordinates and moved to the bottom middle of the big frame. */
export const draw = (canvas, pose) => {
  drawPenelope(shifted(canvas, ...OFFSET), pose, BATTLE_CLUB)
}
