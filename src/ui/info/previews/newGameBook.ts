/**
 * The rules behind the new game book (see NewGameBookPreview.tsx): which page is open, turning
 * pages, and the two names you write on the last spread. Plain functions with no React, so they
 * can be tested on their own.
 *
 * Pages are numbered: 0 is the closed cover, 1 up to the number of story spreads are the story
 * (see NEW_GAME_BOOK_STORY in src/config/newGameBook.ts), and the last one is the names spread.
 */
import { NEW_GAME_BOOK_STORY } from '../../../config/newGameBook'
import { PLAYER_NAME_MAX_LENGTH } from '../../../config/playerCharacter'
import { KINGDOM_NAME_MAX } from '../../../map/mapActions'

/** The closed book's page number. */
export const BOOK_COVER_PAGE = 0

/** The two names written on the last spread. */
export interface BookNames {
  character: string
  kingdom: string
}

/** The last page's number: the spread where you write your names. */
export const lastBookPage = (): number => {
  return NEW_GAME_BOOK_STORY.length + 1
}

/** True on the last spread, where the name boxes and Begin are. */
export const isNamesPage = (page: number): boolean => {
  return page === lastBookPage()
}

/** The page after this one, or the same page at the end of the book. */
export const nextBookPage = (page: number): number => {
  return Math.min(page + 1, lastBookPage())
}

/** The page before this one, or the cover again at the start. */
export const previousBookPage = (page: number): number => {
  return Math.max(page - 1, BOOK_COVER_PAGE)
}

/** Where an arrow key turns to (right goes on, left goes back), or null for any other key. */
export const pageForBookKey = (page: number, key: string): number | null => {
  if (key === 'ArrowRight') return nextBookPage(page)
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

/** The number printed at the foot of one side of an open spread: two pages a spread, 1 on the first left page. */
export const bookPageNumber = (page: number, side: BookSide): number => {
  const pagesBefore = (page - 1) * 2
  return side === 'left' ? pagesBefore + 1 : pagesBefore + 2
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
