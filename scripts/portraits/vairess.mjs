/**
 * Vairess's dialogue portrait (public/art/portraits/vairess.png, 96 x 144).
 *
 * Like Noelani's, for now it's just her sprite made bigger (n: her portrait is a bigger copy of her
 * sprite, kept as its own image so it can be replaced later): scripts/draw-portrait-art.mjs takes
 * the first idle frame of her sheet (public/art/sprites/unique/vairess.png, drawn by
 * scripts/sprites/unique/vairess.mjs) and scales it up 3 times. So when her sprite changes, the
 * portrait follows the next time the art is drawn. She's a small fairy, so she fills less of it
 * than a hero would.
 *
 * To give her a real portrait later, drop a 96 x 144 PNG at public/art/portraits/custom/vairess.png
 * (it wins), or swap `sheet` here for a `draw(canvas)` function.
 *
 * scripts/draw-portrait-art.mjs finds every file in this folder by itself: export `id` and `sheet`.
 */

export const id = 'vairess'

/** Her sprite sheet, inside public/art/sprites/, that the portrait is made from. */
export const sheet = 'unique/vairess.png'
