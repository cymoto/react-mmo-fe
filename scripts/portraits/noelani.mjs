/**
 * Noelani's dialogue portrait (public/art/portraits/noelani.png, 96 x 144).
 *
 * For now it's just her battle sprite made bigger (n: "remove her portrait for now it just looks
 * bad. just use a bigger version of her sprite but keep it its own image so it can be replaced
 * later easier"): scripts/draw-portrait-art.mjs takes the first idle frame of her sheet
 * (public/art/sprites/unique/noelani.png, drawn by scripts/sprites/unique/noelani.mjs) and scales
 * it up 3 times. So when her sprite changes, the portrait follows the next time the art is drawn.
 *
 * To give her a real portrait later, drop a 96 x 144 PNG at public/art/portraits/custom/noelani.png
 * (it wins), or swap `sheet` here for a `draw(canvas)` function again.
 *
 * scripts/draw-portrait-art.mjs finds every file in this folder by itself: export `id` and `sheet`.
 */

export const id = 'noelani'

/** Her battle sprite sheet, inside public/art/sprites/, that the portrait is made from. */
export const sheet = 'unique/noelani.png'
