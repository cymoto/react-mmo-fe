/**
 * The pictures of the usable items (bought at the Bazaar, see src/items/), as 16 x 16
 * grids of letters (see scripts/draw-gear-art.mjs for how letters become pixels). "." is
 * see-through, every other letter is a colour from the picture's palette, and "*"
 * (the glint on the glass) gets no outline.
 */

/** Every item's picture, by item id. */
export const ITEMS = {
  potion: {
    // A round glass flask of red healing draught: a cork, a narrow neck, a shine on the glass.
    colors: { c: '#9a6034', d: '#6a4024', g: '#c8d4e0', r: '#d8402a', o: '#f06a4a', m: '#9a2a22', '*': '#ffffff' },
    rows: [
      '................',
      '......cccc......',
      '......cddc......',
      '.......gg.......',
      '.......gg.......',
      '......gggg......',
      '....gggggggg....',
      '...gg*oooooog...',
      '..gg*ooooooogg..',
      '..grooooooooog..',
      '..grrrooooooog..',
      '..grrrrrrooorg..',
      '..gmrrrrrrrrrg..',
      '...gmmrrrrrmg...',
      '....gggggggg....',
      '................',
    ],
  },
  holyWater: {
    // A tall glass vial of pale blue holy water: a cork, a narrow neck, and a gold cross on the glass.
    colors: { c: '#9a6034', d: '#6a4024', g: '#c8d4e0', w: '#bfe6f6', b: '#8cc8e8', m: '#5a96c0', y: '#f0c840', '*': '#ffffff' },
    rows: [
      '................',
      '......cccc......',
      '......cddc......',
      '.......gg.......',
      '.......gg.......',
      '.....gggggg.....',
      '.....g*wwwwg....',
      '.....g*wywwg....',
      '.....gwyyywg....',
      '.....gwwywwg....',
      '.....gbbybbg....',
      '.....gbbbbbg....',
      '.....gmbbbbg....',
      '.....gmmmmmg....',
      '.....gggggg.....',
      '................',
    ],
  },
  manaPotion: {
    // A round glass flask of deep blue mana draught, like the potion but blue, with a cork and a shine on the glass.
    colors: { c: '#9a6034', d: '#6a4024', g: '#c8d4e0', r: '#2a5ad8', o: '#4a8af0', m: '#22308a', '*': '#ffffff' },
    rows: [
      '................',
      '......cccc......',
      '......cddc......',
      '.......gg.......',
      '.......gg.......',
      '......gggg......',
      '....gggggggg....',
      '...gg*oooooog...',
      '..gg*ooooooogg..',
      '..grooooooooog..',
      '..grrrooooooog..',
      '..grrrrrrooorg..',
      '..gmrrrrrrrrrg..',
      '...gmmrrrrrmg...',
      '....gggggggg....',
      '................',
    ],
  },
}
