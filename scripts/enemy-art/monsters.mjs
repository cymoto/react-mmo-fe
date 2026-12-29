/**
 * Monsters with bodies of their own: the bone hound, the trolls, the robed
 * casters, the wraith, the bog slime, the grave worm and the giant spider.
 */
import { material, SHADOW, tint } from '../pixel-canvas.mjs'
import { BONE, DARK, glowingEyes } from './shared.mjs'

/** A leather pad on the troll's shoulder, where its heavy mortar rests. */
const shoulderPad = (canvas) => {
  canvas.ellipse(7, 15, 4, 3, material('#7a4a2c'))
}

/** A skeletal hound, side on and facing left: a long skull, ribs, four bony legs and a tail. */
const boneHound = (canvas) => {
  canvas.line([13, 18], [29, 18], 2, material(tint(BONE.base, -0.2)), { edge: false })
  for (const x of [16, 19, 22, 25]) canvas.line([x, 16], [x, 23], 1.5, BONE, { edge: false })
  for (const [x, dx] of [[14, -2], [17, 1], [25, -1], [28, 2]]) canvas.line([x, 20], [x + dx, 31], 2, BONE)
  canvas.line([29, 18], [34, 11], 1.5, BONE)
  canvas.ellipse(9, 14, 6, 4.5, BONE)
  canvas.polygon([[2, 15], [6, 13], [6, 19], [3, 19]], BONE)
  for (const x of [3, 5]) canvas.dots([[x, 18]], BONE.edge)
  canvas.polygon([[9, 8], [12, 4], [13, 10]], BONE)
  glowingEyes(canvas, 8.5, 12, 2, '#f87171')
}

/** A big troll: hunched body, small head with tusks and yellow eyes, thick arms and legs. */
const troll = (skin, rocky) => {
  return (canvas) => {
    for (const x of [12, 24]) canvas.line([x, 26], [x + (x < 18 ? -1 : 1), 34], 6, skin)
    canvas.ellipse(18, 20, 12, 10, skin)
    canvas.line([7, 15], [4, 28], 5.5, skin)
    canvas.line([29, 15], [32, 28], 5.5, skin)
    canvas.ellipse(18, 9, 7, 6, skin)
    canvas.rect(14, 8, 22, 9, material(tint(skin.base, -0.4)), { edge: false })
    canvas.dots([[15, 9], [21, 9]], '#facc15')
    canvas.polygon([[14, 12], [15, 15], [16, 12]], BONE)
    canvas.polygon([[20, 12], [21, 15], [22, 12]], BONE)
    canvas.rect(11, 25, 25, 27, material('#5a3e22'))
    if (rocky) for (const [x, y] of [[12, 18], [22, 16], [17, 22], [26, 23], [9, 21]]) canvas.ellipse(x, y, 1.6, 1.3, material(tint(skin.base, -0.25)), { edge: false })
    else for (const [x, y] of [[13, 18], [23, 21]]) canvas.dots([[x, y], [x + 1, y]], tint(skin.base, -0.3))
  }
}

/** A robed caster with a deep hood or a pointed hat, a dark face and glowing eyes (no face shows). */
const caster = (robeColor, eyeColor, hat) => {
  return (canvas) => {
    const robe = material(robeColor)
    canvas.polygon([[12, 14], [24, 14], [29, 35], [7, 35]], robe)
    for (const x of [13, 23]) canvas.line([x, 22], [x + (x < 18 ? -1 : 1), 34], 1, { ...robe, base: robe.shade, light: robe.shade }, { edge: false })
    canvas.line([12, 16], [8, 25], 3.5, robe)
    canvas.line([24, 16], [28, 25], 3.5, robe)
    if (hat === 'pointed') {
      canvas.ellipse(18, 10, 6, 5, robe)
      canvas.polygon([[9, 7], [27, 7], [21, 4], [20, -1], [14, 4]], robe)
      canvas.rect(9, 6, 27, 7, material(tint(robeColor, 0.4)))
    } else {
      canvas.ellipse(18, 9, 7, 7, robe)
    }
    canvas.ellipse(18, 11, 4, 3.5, DARK, { edge: false })
    glowingEyes(canvas, 18, 10, 2, eyeColor)
  }
}

/** Snowflakes around the ice wizard. */
const frost = (canvas) => {
  for (const [x, y] of [[4, 6], [32, 10], [6, 28]]) canvas.dots([[x, y], [x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]], '#e0f2fe')
}

/** A little skull pendant on the necromancer's chest. */
const skullPendant = (canvas) => {
  canvas.ellipse(18, 19, 2.5, 2, BONE)
  canvas.dots([[17, 19], [19, 19]], SHADOW)
}

/** A wraith: a pale, see-through-looking ghost with a ragged trailing hem, hollow eyes and wispy arms. */
const wraith = (canvas) => {
  const mist = material('#a5b4fc')
  const pale = material('#c7d2fe')
  const hem = []
  for (let i = 0; i <= 8; i++) hem.push([28 - i * 2.5, 30 + (i % 2 === 0 ? 5 : 0)])
  canvas.polygon([[11, 10], [25, 10], [28, 30], ...hem, [8, 30]], mist)
  canvas.line([11, 16], [3, 24], 3, pale)
  canvas.line([25, 16], [33, 24], 3, pale)
  canvas.ellipse(18, 10, 8, 8, pale)
  canvas.ellipse(15, 10, 2, 2.5, DARK, { edge: false })
  canvas.ellipse(21, 10, 2, 2.5, DARK, { edge: false })
  canvas.ellipse(18, 15, 1.5, 1.5, DARK, { edge: false })
  // A soft glow streak, so it looks like it's made of light.
  for (const [x, y] of [[13, 5], [12, 6], [10, 20], [10, 21]]) canvas.dots([[x, y]], '#eef2ff')
}

/** A bog slime: a green blob with a shine, two eyes and drips. */
const bogSlime = (canvas) => {
  const slime = material('#65a30d')
  canvas.polygon([[3, 34], [5, 22], [10, 14], [18, 11], [26, 14], [31, 22], [33, 34]], slime)
  canvas.ellipse(18, 23, 14, 11, slime)
  canvas.ellipse(13, 21, 3, 3.5, material('#f7fee7'))
  canvas.ellipse(23, 21, 3, 3.5, material('#f7fee7'))
  canvas.dots([[13, 22], [23, 22], [14, 22], [24, 22]], SHADOW)
  canvas.ellipse(11, 15, 3, 1.5, material('#bef264'), { edge: false })
  for (const x of [8, 27]) canvas.ellipse(x, 34, 1.5, 1.5, slime)
  canvas.rect(14, 28, 22, 29, material('#365314'), { edge: false })
}

/** A grave worm rearing out of a dirt mound, segment by segment, with a round mouth full of teeth. */
const graveWorm = (canvas) => {
  const skin = material('#b45309')
  canvas.ellipse(18, 33, 15, 4, material('#5a3e22'))
  const segments = [[22, 28], [24, 23], [23, 18], [20, 13], [15, 10]]
  segments.forEach(([x, y], i) => canvas.ellipse(x, y, 5 - i * 0.2, 4.5, skin))
  for (const [x, y] of segments.slice(0, 4)) canvas.rect(x - 4, y + 2, x + 3, y + 2, skin.edge, { edge: false })
  canvas.ellipse(11, 9, 4, 4, material('#7c2d12'))
  canvas.ellipse(10, 9, 2.5, 2.5, DARK, { edge: false })
  for (const [x, y] of [[9, 7], [12, 8], [9, 11], [11, 11]]) canvas.dots([[x, y]], '#f4f1e6')
  canvas.dots([[17, 7]], tint(skin.base, 0.5))
}

/**
 * A giant spider side on, facing left: eight jointed legs arching up around
 * its body (the far ones darker), a big hairy back half with an orange mark,
 * a cluster of glowing red eyes and two fangs dripping green poison.
 */
const giantSpider = (canvas) => {
  const body = material('#6b5545')
  const nearLeg = material('#5e4a3c')
  const farLeg = material('#3f332b')
  const hair = tint('#6b5545', 0.35)
  const hips = [[13, 25], [15, 26], [17, 26], [19, 25]]
  const knees = [[5, 16], [9, 13], [24, 12], [30, 14]]
  const feet = [[1, 35], [6, 35], [25, 35], [33, 35]]
  const leg = (hip, knee, foot, mat) => {
    canvas.line(hip, knee, 2, mat)
    canvas.line(knee, foot, 1.4, mat)
    canvas.dots([[knee[0], knee[1] - 1]], hair)
  }
  hips.forEach((hip, i) => leg([hip[0] + 1, hip[1] - 1], [knees[i][0] + (i < 2 ? 3 : -3), knees[i][1] + 2], [feet[i][0] + (i < 2 ? 3 : -3), 34], farLeg))
  hips.forEach((hip, i) => leg(hip, knees[i], feet[i], nearLeg))
  canvas.ellipse(25, 21, 9, 7, body)
  for (const [x, y] of [[18, 16], [22, 14], [27, 14], [31, 16], [33, 20]]) canvas.dots([[x, y], [x + 1, y]], hair)
  canvas.polygon([[20, 18], [25, 16], [30, 18], [25, 19]], material('#c2410c'), { edge: false })
  canvas.polygon([[22, 22], [25, 20], [28, 22], [25, 23]], material('#c2410c'), { edge: false })
  canvas.ellipse(11, 24, 6, 4.5, body)
  canvas.rect(6, 20, 10, 23, material('#2a211c'), { edge: false })
  for (const [x, y, big] of [[8, 21, true], [6, 22, true], [9, 20, false], [5, 20, false], [7, 20, false], [10, 22, false]]) canvas.dots([[x, y]], big ? '#fecaca' : '#f87171')
  for (const [x0, x1] of [[6, 5], [9, 9]]) {
    canvas.line([x0, 27], [x1, 31], 1.6, material('#7f1d1d'))
    canvas.dots([[x1, 32]], '#84cc16')
  }
  canvas.dots([[5, 34]], '#84cc16')
}

/** Every monster's picture, by enemy kind. */
export const MONSTER_PICTURES = {
  bone_hound: boneHound,
  rock_troll: troll(material('#8a8f99'), true),
  club_troll: troll(material('#6b8f4e'), false),
  troll_mortarman: (canvas) => {
    troll(material('#8c6e4a'), false)(canvas)
    shoulderPad(canvas)
  },
  ice_wizard: (canvas) => {
    caster('#3b82c4', '#7dd3fc', 'pointed')(canvas)
    frost(canvas)
  },
  necromancer: (canvas) => {
    caster('#4c1d95', '#4ade80', 'hood')(canvas)
    skullPendant(canvas)
  },
  wraith,
  bog_slime: bogSlime,
  grave_worm: graveWorm,
  giant_spider: giantSpider,
}
