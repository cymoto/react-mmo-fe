/**
 * The rules behind the new game book (see NewGameBookPreview.tsx): which page is open, turning
 * pages, and the two names you write on the last spread. Plain functions with no React, so they
 * can be tested on their own.
 *
 * "Page" here means an open spread (both sides you see at once). Pages are numbered: 0 is the
 * closed cover, then the story's spreads, two story pages each in the order they're listed (see
 * NEW_GAME_BOOK_PAGES in src/config/newGameBook.ts; a lone last story page gets a blank page facing
 * it), and the last one is the names spread. Everything follows from that list, so adding a story
 * page needs no change here. Every function takes the list as its last argument, the real story
 * when it's left out, so the tests can try stories of any length.
 */
import { NEW_GAME_BOOK_PAGES, type StoryPage } from '../../../config/newGameBook'
import { PLAYER_NAME_MAX_LENGTH } from '../../../config/playerCharacter'
import { KINGDOM_NAME_MAX } from '../../../map/mapActions'

/** The closed book's page number. */
export const BOOK_COVER_PAGE = 0

/** The two names written on the last spread. */
export interface BookNames {
  character: string
  kingdom: string
}

/** How many story pages fit on one open spread: one on the left, one on the right. */
const STORY_PAGES_PER_SPREAD = 2

/** How many spreads the story takes, before the names spread. */
const storySpreadCount = (story: readonly StoryPage[]): number => {
  return Math.ceil(story.length / STORY_PAGES_PER_SPREAD)
}

/** The last page's number: the spread where you write your names. */
export const lastBookPage = (story: readonly StoryPage[] = NEW_GAME_BOOK_PAGES): number => {
  return storySpreadCount(story) + 1
}

/** True on the last spread, where the name boxes and Begin are. */
export const isNamesPage = (page: number, story: readonly StoryPage[] = NEW_GAME_BOOK_PAGES): boolean => {
  return page === lastBookPage(story)
}

/** The page after this one, or the same page at the end of the book. */
export const nextBookPage = (page: number, story: readonly StoryPage[] = NEW_GAME_BOOK_PAGES): number => {
  return Math.min(page + 1, lastBookPage(story))
}

/** The page before this one, or the cover again at the start. */
export const previousBookPage = (page: number): number => {
  return Math.max(page - 1, BOOK_COVER_PAGE)
}

/** Where an arrow key turns to (right goes on, left goes back), or null for any other key. */
export const pageForBookKey = (page: number, key: string, story: readonly StoryPage[] = NEW_GAME_BOOK_PAGES): number | null => {
  if (key === 'ArrowRight') return nextBookPage(page, story)
  if (key === 'ArrowLeft') return previousBookPage(page)
  return null
}

/** Which way a page turns: on through the book, or back toward the cover. */
export type TurnWay = 'next' | 'back'

/** A side of the open book. */
export type BookSide = 'left' | 'right'

/**
 * Which way a leaf turns going from one page to another, or null when no leaf turns: staying
 * put, or opening or closing the book (the cover swings then instead of a leaf).
 */
export const leafTurnBetween = (from: number, to: number): TurnWay | null => {
  const bothOpen = from !== BOOK_COVER_PAGE && to !== BOOK_COVER_PAGE
  if (!bothOpen || from === to) return null
  return to > from ? 'next' : 'back'
}

/** The side a turning leaf lifts off: the right page going on, the left page going back. */
export const liftingSide = (way: TurnWay): BookSide => {
  return way === 'next' ? 'right' : 'left'
}

/** The side a turning leaf lands on, across the spine from where it lifted. */
export const landingSide = (way: TurnWay): BookSide => {
  return way === 'next' ? 'left' : 'right'
}

/**
 * What one side of an open spread holds: a story page, a blank page (facing a lone last story
 * page), or one of the names spread's two pages (your character's name left, your kingdom's right).
 */
export type BookPageContent = { kind: 'story'; page: StoryPage } | { kind: 'blank' } | { kind: 'character-name' } | { kind: 'kingdom-name' }

/** Where a side sits in the book counting every side from 0: the first spread's left is 0, its right 1, and so on. */
const sideIndex = (page: number, side: BookSide): number => {
  return (page - 1) * STORY_PAGES_PER_SPREAD + (side === 'left' ? 0 : 1)
}

/** What's on one side of an open spread (see BookPageContent). */
export const pageOnSide = (page: number, side: BookSide, story: readonly StoryPage[] = NEW_GAME_BOOK_PAGES): BookPageContent => {
  if (isNamesPage(page, story)) return side === 'left' ? { kind: 'character-name' } : { kind: 'kingdom-name' }
  const storyPage = story[sideIndex(page, side)]
  return storyPage ? { kind: 'story', page: storyPage } : { kind: 'blank' }
}

/**
 * The number printed at the foot of one side of an open spread: two pages a spread, 1 on the first
 * left page. A blank page still counts but prints no number (null), as in a real book.
 */
export const bookPageNumber = (page: number, side: BookSide, story: readonly StoryPage[] = NEW_GAME_BOOK_PAGES): number | null => {
  if (pageOnSide(page, side, story).kind === 'blank') return null
  return sideIndex(page, side) + 1
}

/** The names without spaces at the ends, cut to the game's own limits (the character maker's and the kingdom's). */
export const trimmedBookNames = (names: BookNames): BookNames => {
  return {
    character: names.character.trim().slice(0, PLAYER_NAME_MAX_LENGTH),
    kingdom: names.kingdom.trim().slice(0, KINGDOM_NAME_MAX),
  }
}

/** True once both names are written (spaces alone don't count). */
export const canBegin = (names: BookNames): boolean => {
  const trimmed = trimmedBookNames(names)
  return trimmed.character.length > 0 && trimmed.kingdom.length > 0
}

/** What the preview's Begin button says it would do, or null while a name is missing. Nothing is saved. */
export const beginLine = (names: BookNames): string | null => {
  if (!canBegin(names)) return null
  const trimmed = trimmedBookNames(names)
  return `Would start a new game as ${trimmed.character} of ${trimmed.kingdom}`
}
