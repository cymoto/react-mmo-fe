/**
 * Penelope's own standing sprite sheet (unique/penelope.png), used everywhere outside battle: the
 * Inn, the hero cards, her round portrait and her dialogue portrait. In battle she has a battle
 * sheet of her own with much bigger frames (./penelope-battle.mjs), because her club is about
 * twice her height (n) and a hero frame can't hold it. A unique hero (src/config/uniqueHeroes.ts)
 * is drawn whole on one sheet, with no layers stacked on top, because her outfit and club are her
 * own and never change. It's the same size and rows as a hero sheet (192 x 288: idle, walk,
 * swing, shoot-bow, shoot-gun, cast) and faces right like the heroes.
 *
 * Her look (n): a girl with spiky red hair in a black and white maid dress with an apron and a
 * frilly headband, a huge spiked club on her shoulder.
 * - idle and walk: she stands (or walks) like a hero with the club on her shoulder, held in her
 *   front hand, its spiked head up behind her. Here it's as big as fits a hero frame, about her
 *   own height.
 * - swing, shoot-bow and shoot-gun: there's no room to swing it in a hero frame, so she hefts it on
 *   her shoulder (lifts it and lets it thump back down). Her real smash is in her battle sheet.
 * - cast: the club planted behind her in her back hand, her front hand raised like a hero's.
 *
 * Her parts are in parts/: penelopeLook.mjs (colours and club sizes), penelopePoses.mjs and
 * penelopeParts.mjs (her dress, hair, headband and club), shared with her battle sheet.
 *
 * scripts/draw-sprite-sheets.mjs finds every file in this folder by itself: export `id`, `draw`,
 * and `poses` for any row whose poses aren't the heroes' own (here, every row).
 */
import { drawPenelope } from './parts/penelopeParts.mjs'
import { STANDING_CLUB } from './parts/penelopeLook.mjs'
import { STANDING_POSES } from './parts/penelopePoses.mjs'

export const id = 'penelope'

/** Every row's poses are her own (see parts/penelopePoses.mjs). */
export const poses = STANDING_POSES

/** One frame of her, with the club as big as a hero frame holds. */
export const draw = (canvas, pose) => {
  drawPenelope(canvas, pose, STANDING_CLUB)
}
