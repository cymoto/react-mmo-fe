/**
 * The new game book: the big book that opens when a new game starts (only a preview on the
 * Info tab's Previews page for now, see src/ui/info/previews/NewGameBookPreview.tsx).
 * Change the words here and the book picks them up.
 */

/** The title on the book's leather cover (a guess: the game has no name yet besides its web address). */
export const NEW_GAME_BOOK_TITLE = 'The Chronicle of the Realm'

/** The small line under the title on the cover (a guess). */
export const NEW_GAME_BOOK_SUBTITLE = 'Being a true account of a kingdom and its keeper'

/** One open spread of the story: the words on the left page and on the right page, a paragraph per string. */
export interface StorySpread {
  left: readonly string[]
  right: readonly string[]
}

/**
 * The story told before you write your names, one spread per entry (written for the preview; the
 * villains are the game's own undead bosses, led by the Lich of Ehramast). Add or remove spreads freely.
 */
export const NEW_GAME_BOOK_STORY: readonly StorySpread[] = [
  {
    left: [
      'Long ago, the old kingdom fell. Its king was lost, its castle stood empty, and the villages along the roads were left to fend for themselves.',
      'For a hundred years the land was quiet, tilled by farmers and watched over by no one.',
    ],
    right: [
      'Now the quiet is broken. In the north, the Lich of Ehramast has woken in his tomb, and the dead walk again at his word.',
      'Bone priests, drowned sailors and hollow kings march under his banner, and every village they reach is burned.',
    ],
  },
  {
    left: [
      'The villages need a ruler. Someone to raise walls and garrisons, to send convoys along the roads, and to gather heroes at the inn.',
      'Copper from the mines, arrows from the fletchers, faith from the temples: all of it will be needed.',
    ],
    right: [
      'The old castle has opened its gates to you. What you build here, and who you lead, is yours to write.',
      'Turn the page, and put your name in the chronicle.',
    ],
  },
]
