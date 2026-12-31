/**
 * Penelope's poses, for both of her sheets. Every point is in a hero frame's own coordinates
 * (48 x 48, her feet on y = 45; see scripts/sprites/frame.mjs), so she stands where a hero does.
 *
 * A pose is a hero pose (bob, front and back hands, feet, raised) plus where her club is:
 * - club.dir: which way the club points from its handle toward its spiked head, as [dx, dy],
 * - club.base: where the end of its handle is, when it's planted on the ground (else it's held
 *   in her front hand, the pose's `front`),
 * - club.layer: 'back' when it's behind all of her (swung behind her back, or planted behind
 *   her), or 'front' when it's over everything but her front arm (on her shoulder, lying across
 *   the back of her head and hair, or swung down in front of her), so her hand closes over it.
 * - palm: her front hand is open and held out (Bodyguard: "stay behind me").
 */

/** Feet side by side, standing (the heroes' own). */
const STANDING = [[26, 45], [22, 45]]
/** Feet set wide apart, braced: for the smash and for guarding. */
const BRACED = [[29, 45], [18, 45]]
/** The front foot stepped further in for the impact of the smash. */
const LUNGED = [[31, 45], [17, 45]]

/** The club resting on her shoulder, pointing up and back behind her head. */
const SHOULDERED = [-0.62, -0.78]
/** Her standing sheet's club leans back a little more, so its head stays inside the small hero frame. */
const SHOULDERED_LOW = [-0.72, -0.69]
/** The club planted upright on its handle behind her, leaning a hair forward. */
const PLANTED = { base: [11, 43], dir: [0.06, -1], layer: 'back' }

/** Her front hand holding the club on her shoulder, and her back hand hanging at her side, in each idle frame. */
const shoulderedIdle = (dir) => [0, 0, 1, 1].map((bob) => ({ bob, front: [30, 29 + bob], back: [19, 32 + bob], feet: STANDING, club: { dir, layer: 'front' } }))

/** Walking with the club on her shoulder: the heroes' steps, her back arm swinging, the club bobbing with her. */
const shoulderedWalk = (dir) => [
  { bob: 0, front: [30, 29], back: [22, 31], feet: [[30, 45], [18, 45]], club: { dir, layer: 'front' } },
  { bob: 1, front: [30, 30], back: [20, 33], feet: [[25, 44], [23, 45]], club: { dir, layer: 'front' } },
  { bob: 0, front: [30, 29], back: [17, 32], feet: [[18, 45], [30, 45]], club: { dir, layer: 'front' } },
  { bob: 1, front: [30, 30], back: [20, 33], feet: [[23, 45], [25, 44]], club: { dir, layer: 'front' } },
]

/**
 * The windup smash (her attack in battle), four frames, played over the Great Hammer's beats
 * on a fight card (src/config/hammerSmash.ts: frame 1 the windup, 2 held at the top, 3 the drop,
 * 4 from the impact on):
 * 1. she hauls the club up off her shoulder with both hands, its head rising up behind her,
 * 2. at the top she has it cocked right back over her head, the head out behind her back,
 * 3. it whips over and forward (the fast drop),
 * 4. it slams down in front of her, its head on the ground, her front foot stepped in.
 */
const SMASH = [
  { bob: 0, front: [21, 14], back: [24, 17], feet: BRACED, raised: true, club: { dir: [-0.75, -0.66], layer: 'back' } },
  { bob: 0, front: [25, 10], back: [24, 12], feet: BRACED, raised: true, club: { dir: [-0.96, 0.15], layer: 'back' } },
  { bob: 1, front: [35, 16], back: [31, 19], feet: BRACED, club: { dir: [0.82, -0.57], layer: 'front' } },
  { bob: 2, front: [35, 25], back: [30, 27], feet: LUNGED, club: { dir: [0.99, 0.14], layer: 'front' } },
]

/**
 * Bodyguard: she plants the club upright behind her and holds it with her back hand, sets her feet
 * and throws her front arm out, palm open, to keep the hit off the one she guards. Frame 1 is the
 * arm going out; 2 to 4 hold it there, breathing, so the row can loop while she guards.
 */
const BODYGUARD = [
  { bob: 0, front: [34, 26], back: [12, 30], feet: BRACED, palm: true, club: PLANTED },
  { bob: 0, front: [38, 23], back: [12, 30], feet: BRACED, palm: true, club: PLANTED },
  { bob: 1, front: [38, 24], back: [12, 31], feet: BRACED, palm: true, club: PLANTED },
  { bob: 1, front: [38, 24], back: [12, 31], feet: BRACED, palm: true, club: PLANTED },
]

/** Casting a spell or miracle: the club planted behind her in her back hand, her front hand raised like the heroes'. */
const CAST = [
  { bob: 0, front: [29, 27], back: [12, 30], feet: STANDING, club: PLANTED },
  { bob: 0, front: [33, 21], back: [12, 30], feet: STANDING, club: PLANTED },
  { bob: 1, front: [36, 19], back: [12, 31], feet: STANDING, club: PLANTED },
  { bob: 1, front: [34, 22], back: [12, 31], feet: STANDING, club: PLANTED },
]

/** The club lifted off her shoulder by her hand, tipping back flatter like a lever. */
const HEFTED = [-0.8, -0.6]

/**
 * Her standing sheet's attack rows (only seen in the Info previews: in battle she uses her battle
 * sheet's smash). A hero frame is too small to swing her club in, so she hefts it on her shoulder
 * instead: lifts it a little off, holds, and lets it drop back with a thump.
 */
const HEFT = [
  { bob: 0, front: [30, 29], back: [19, 32], feet: BRACED, club: { dir: SHOULDERED_LOW, layer: 'front' } },
  { bob: 0, front: [31, 27], back: [19, 31], feet: BRACED, club: { dir: HEFTED, layer: 'front' } },
  { bob: 0, front: [31, 27], back: [19, 31], feet: BRACED, club: { dir: HEFTED, layer: 'front' } },
  { bob: 1, front: [30, 30], back: [19, 33], feet: BRACED, club: { dir: SHOULDERED_LOW, layer: 'front' } },
]

/** Her battle sheet's rows, in order (layout.json's battleSheets lists them). */
export const BATTLE_ROWS = {
  idle: shoulderedIdle(SHOULDERED),
  walk: shoulderedWalk(SHOULDERED),
  smash: SMASH,
  bodyguard: BODYGUARD,
  cast: CAST,
}

/** Her standing sheet's poses for every hero row (it's cut like a hero sheet). */
export const STANDING_POSES = {
  idle: shoulderedIdle(SHOULDERED_LOW),
  walk: shoulderedWalk(SHOULDERED_LOW),
  swing: HEFT,
  'shoot-bow': HEFT,
  'shoot-gun': HEFT,
  cast: CAST,
}
