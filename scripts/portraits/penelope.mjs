/**
 * Penelope's dialogue portrait (public/art/portraits/penelope.png, 96 x 144).
 *
 * Like Noelani's and Vairess's, for now it's just her sprite made bigger (n: her portrait is a
 * bigger copy of her sprite, kept as its own image so it can be replaced later):
 * scripts/draw-portrait-art.mjs takes the first idle frame of her standing sheet
 * (public/art/sprites/unique/penelope.png, drawn by scripts/sprites/unique/penelope.mjs) and scales
 * it up 3 times. So when her sprite changes, the portrait follows the next time the art is drawn.
 *
 * To give her a real portrait later, drop a 96 x 144 PNG at public/art/portraits/custom/penelope.png
 * (it wins), or swap `sheet` here for a `draw(canvas)` function.
 *
 * scripts/draw-portrait-art.mjs finds every file in this folder by itself: export `id` and `sheet`.
 */

export const id = 'penelope'

/** Her standing sprite sheet, inside public/art/sprites/, that the portrait is made from. */
export const sheet = 'unique/penelope.png'
