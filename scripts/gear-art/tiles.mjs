/**
 * The battle grid tiles, as 16 x 16 grids of letters (see
 * scripts/draw-gear-art.mjs). These fill the whole square and get no outline.
 */

/** The grass colours, shared by the tiles drawn on grass. */
const GRASS = { g: '#4f8a3c', h: '#6aa84f', d: '#3d6e2e' }

/** Every grid tile's picture, by terrain id. */
export const TILES = {
  /** Grassy plains, with lighter and darker tufts. Anyone can walk here. */
  grass: {
    colors: GRASS,
    rows: [
      'gggggggggggggggg',
      'gghgggggggggdggg',
      'ghhgggggggggggdg',
      'gggggdgggggggggg',
      'gggggggggghggggg',
      'gggggggghhgggggg',
      'gdgggggggggggdgg',
      'gggggggggggggggg',
      'ggghgggggdgggggg',
      'gghhggggggggghgg',
      'gggggggggggghhgg',
      'ggggggdggggggggg',
      'gggggggggggggggg',
      'gdggggghgggggdgg',
      'ggggggghhggggggg',
      'gggggggggggggggg',
    ],
  },
  /** A grey mountain with a snowy peak. Nobody can walk here or shoot through it. */
  mountain: {
    colors: { ...GRASS, w: '#f0f1f6', l: '#a3a8b4', s: '#7a7f8c', d: '#555a66' },
    rows: [
      'gggggggggggggggg',
      'gggggggwwggggggg',
      'ggggggwwwsgggggg',
      'gggggwwwsssggggg',
      'gggglllssssdgggg',
      'ggggllssssssdggg',
      'gggllsssssssddgg',
      'gglllssssssssddg',
      'gllsssssssssssdd',
      'llsssssssssssddd',
      'lssssdssssssdddd',
      'sssssddsssssdddd',
      'ssssdddssssddddd',
      'dddddddddddddddd',
      'dddddddddddddddd',
      'dddddddddddddddd',
    ],
  },
  /** Water with ripples. Nobody can walk here, but shots and spells fly over it. */
  lake: {
    colors: { u: '#3b82c4', c: '#7cc4f0', v: '#2c64a0' },
    rows: [
      'uuuuuuuuuuuuuuuu',
      'uuccuuuuuuuuuuuu',
      'uuuuccuuuuuvuuuu',
      'uuuuuuuuuuuuuuuu',
      'uuuuuuuuuccuuuuu',
      'uvuuuuuuuuuccuuu',
      'uuuuuuuuuuuuuuuu',
      'uuuccuuuuuuuuuvu',
      'uuuuuccuuuuuuuuu',
      'uuuuuuuuuuuuuuuu',
      'uuuuuuuuuvuccuuu',
      'uuuuuuuuuuuuucuu',
      'uccuuuuuuuuuuuuu',
      'uuuccuuvuuuuuuuu',
      'uuuuuuuuuuuuuuuu',
      'uuuuuuuuuuuuuuuu',
    ],
  },
  /** Trees on grass. Anyone can walk here and shots fly through, but it's easier to dodge in the trees. */
  forest: {
    colors: { ...GRASS, t: '#2f6b2a', l: '#4a9a3a', k: '#6b4a2a', s: '#1f4a1c' },
    rows: [
      'gggggggggggggggg',
      'ggtttgggggtttggg',
      'gtllltgggtllltgg',
      'tllllttsgtlllttg',
      'tllltttsgtllttts',
      'gttttttsggtttttg',
      'ggsskssgggsskssg',
      'gggkkgggggggkkgg',
      'gggkkggtttggkkgg',
      'gggggggtlltggggg',
      'ggggggtllllttggg',
      'ggggggtllltttsgg',
      'gggggggtttttsggg',
      'gggggggggkkggggg',
      'gggggggggkkggggg',
      'gggggggggggggggg',
    ],
  },
  /** Ice from the Ice Wall spell, on grass. Nobody can walk here or shoot through it, until it melts. */
  ice: {
    colors: { ...GRASS, i: '#9fd8f5', w: '#f0faff', b: '#5aa8dc' },
    rows: [
      'gggggggggggggggg',
      'gbbbbbbbbbbbbbbg',
      'gbwwiiiiiiiiiibg',
      'gbwiiiiiiiwiiibg',
      'gbiiiiiiiwwiiibg',
      'gbiiiiiiiwiiiibg',
      'gbiiiiiiiiiiiibg',
      'gbiiwiiiiiiiiibg',
      'gbiwwiiiiiiiiibg',
      'gbiwiiiiiiiiiibg',
      'gbiiiiiiiiiwiibg',
      'gbiiiiiiiiwwiibg',
      'gbiiiiiiiiwiiibg',
      'gbiiiiiiiiiiiibg',
      'gbbbbbbbbbbbbbbg',
      'gggggggggggggggg',
    ],
  },
  /**
   * A stretch of a village's stone wall, seen from above: a walkway running up
   * and down between two rows of battlements (the wall runs down a column). Nobody can walk here, but shots and spells fly over it.
   */
  rampart: {
    colors: { s: '#8a8f99', l: '#b4b8c2', d: '#5a5f6b', k: '#3d414b', w: '#9a9ea8' },
    rows: [
      'lskwwwwwwwwwwkls',
      'sdkwwwwwwwwwwksd',
      'lskwlwwwwlwwwkls',
      'sdkwwwwwwwwwwksd',
      'lskwwwwwwwwwwkls',
      'sdkwwwwwwwwwwksd',
      'lskwwwlwwwwwwkls',
      'sdkwwwwwwwwlwksd',
      'lskwwwwwwwwwwkls',
      'sdkwwwwwwwwwwksd',
      'lskwwwwwwwwwwkls',
      'sdkwwwwwlwwwwksd',
      'lskwlwwwwwwwwkls',
      'sdkwwwwwwwwwwksd',
      'lskwwwwwwwwwwkls',
      'sdkwwwwwwwwwwksd',
    ],
  },
  /**
   * The gateway in a village's wall: a worn dirt road between stone posts.
   * A gate door stands on it until it's broken down; after that anyone can walk through.
   */
  gate: {
    colors: { s: '#8a8f99', l: '#b4b8c2', d: '#5a5f6b', r: '#9a7a52', p: '#b08e62', q: '#7d6040' },
    rows: [
      'slrrrrrrrrrrrrls',
      'sdrrprrrrrrqrrds',
      'slrrrrrrrrrrrrls',
      'sdrrrrqrrrrrrrds',
      'slrrrrrrrrprrrls',
      'sdrprrrrrrrrrrds',
      'slrrrrrrrrrrrqls',
      'sdrrrrrprrrrrrds',
      'slrqrrrrrrrrrrls',
      'sdrrrrrrrrrrprds',
      'slrrrrrqrrrrrrls',
      'sdrrprrrrrrrrrds',
      'slrrrrrrrrrqrrls',
      'sdrrrrrrprrrrrds',
      'slrrqrrrrrrrrrls',
      'sdrrrrrrrrrrrrds',
    ],
  },
  /**
   * A ship's deck (boarding battles): wooden planks running left to right, with dark
   * seams between them and a few nail heads and knots. Anyone can walk here.
   */
  deck: {
    colors: { p: '#a8743e', l: '#bf8a4e', d: '#6e4520', n: '#3a2a1a' },
    rows: [
      'pppppppplppppppp',
      'ppnpppppppppnppp',
      'pppplpppppppppll',
      'dddddddddddddddd',
      'llpppppppppplppp',
      'pppppnpppppppppn',
      'ppppppplpppppppp',
      'dddddddddddddddd',
      'pppplpppppppppll',
      'pnpppppppppnpppp',
      'pppppppplppppppp',
      'dddddddddddddddd',
      'lppppppppplppppp',
      'pppppnpppppppnpp',
      'ppppppplpppppppp',
      'dddddddddddddddd',
    ],
  },
  /**
   * A mast standing on the deck, seen from above: a round wooden trunk with rope
   * coiled round its foot, on the planks. Nobody can walk here or shoot through it.
   */
  mast: {
    colors: { p: '#a8743e', d: '#6e4520', t: '#5a3818', m: '#7a4e26', h: '#9a6634', r: '#d8c08a' },
    rows: [
      'pppppppppppppppp',
      'pppppppppppppppp',
      'dddddrrrrrrddddd',
      'ppprrrrrrrrrrppp',
      'pprrrttttttrrrpp',
      'pprrtmmmmmmtrrpp',
      'dprrtmhhmmmtrrpd',
      'pprtmmhmmmmmtrpp',
      'pprtmmmmmmmmtrpp',
      'pprrtmmmmmmtrrpp',
      'dprrtmmmmmmtrrpd',
      'pprrrttttttrrrpp',
      'ppprrrrrrrrrrppp',
      'dddddrrrrrrddddd',
      'pppppppppppppppp',
      'pppppppppppppppp',
    ],
  },
}
