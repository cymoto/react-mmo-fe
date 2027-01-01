/**
 * The new game book: the big book that opens when a new game starts (only a preview on the
 * Info tab's Previews page for now, see src/ui/info/previews/NewGameBookPreview.tsx).
 * Change the words here and the book picks them up.
 */

/** The title on the book's leather cover (a guess: the game has no name yet besides its web address). */
export const NEW_GAME_BOOK_TITLE = 'The Chronicle of the Realm'

/** The small line under the title on the cover (a guess). */
export const NEW_GAME_BOOK_SUBTITLE = 'Being a true account of a kingdom and its keeper'

/**
 * One page of the story. Only `paragraphs` is needed; the book works out the rest (which spread
 * the page lands on, its page number, the page turns, the blank page facing a lone last page).
 * How to add a page: see newGameBook.README.md beside this file.
 */
export interface StoryPage {
  /** A heading at the top of the page (optional). */
  title?: string
  /** The page's words, one string per paragraph, in order. */
  paragraphs: readonly string[]
  /** A picture over the words (optional), as a site path: '/art/book/castle.png' is the file public/art/book/castle.png. */
  picture?: string
}

/*
 * How much fits on one page. A page is measured in letters: the title, the paragraphs and the
 * picture each take up some, and a page over the limit fails the story book check
 * (src/ui/info/previews/tests/storyBookCheck.test.ts). The numbers are guesses for the open book at
 * its full width (900px; text 17px Georgia): about 16 lines of 42 letters, kept a little under
 * that because the book shrinks on smaller screens.
 */
/** The most letters a story page can hold (a guess, see above). */
export const STORY_PAGE_MAX_LETTERS = 550
/** How many letters' room a title takes: a bigger line and the gap under it (a guess). */
export const STORY_TITLE_LETTERS = 60
/** How many letters' room a picture takes: it is drawn up to 35% of the page's height (a guess). */
export const STORY_PICTURE_LETTERS = 220

/**
 * The story told before you write your names, two pages to an open spread, read in order (written
 * for the preview; the villains are the game's own undead bosses, led by the Lich of Ehramast).
 * Add, remove or reorder pages freely: nothing else needs to change. A page to copy:
 *
 *   {
 *     title: 'The Old Road', // optional: a heading at the top of the page
 *     paragraphs: ['The first paragraph.', 'The second paragraph.'],
 *     picture: '/art/book/old-road.png', // optional: the file public/art/book/old-road.png
 *   },
 *
 * Then run `npm run check-content`: it names any page that's empty, too long or missing its picture.
 */
export const NEW_GAME_BOOK_PAGES: readonly StoryPage[] = [
  {
    paragraphs: [
      'Long ago, the old kingdom fell. Its king was lost, its castle stood empty, and the villages along the roads were left to fend for themselves.',
      'For a hundred years the land was quiet, tilled by farmers and watched over by no one.',
    ],
  },
  {
    paragraphs: [
      'Now the quiet is broken. In the north, the Lich of Ehramast has woken in his tomb, and the dead walk again at his word.',
      'Bone priests, drowned sailors and hollow kings march under his banner, and every village they reach is burned.',
    ],
  },
  {
    paragraphs: [
      'The villages need a ruler. Someone to raise walls and garrisons, to send convoys along the roads, and to gather heroes at the inn.',
      'Copper from the mines, arrows from the fletchers, faith from the temples: all of it will be needed.',
    ],
  },
  {
    paragraphs: [
      'The old castle has opened its gates to you. What you build here, and who you lead, is yours to write.',
      'Turn the page, and put your name in the chronicle.',
    ],
  },
]
