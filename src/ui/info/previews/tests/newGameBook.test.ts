import { describe, expect, it } from 'vitest'
import { PLAYER_NAME_MAX_LENGTH } from '../../../../config/playerCharacter'
import { KINGDOM_NAME_MAX } from '../../../../map/mapActions'
import { NEW_GAME_BOOK_PAGES, type StoryPage } from '../../../../config/newGameBook'
import {
  BOOK_COVER_PAGE,
  beginLine,
  bookPageNumber,
  canBegin,
  isNamesPage,
  landingSide,
  lastBookPage,
  leafTurnBetween,
  pageOnSide,
  liftingSide,
  nextBookPage,
  pageForBookKey,
  previousBookPage,
  trimmedBookNames,
} from '../newGameBook'

/** A made-up story of this many pages, page 1 saying "page 1" and so on. */
const storyOf = (count: number): StoryPage[] => {
  return Array.from({ length: count }, (_, index) => ({ paragraphs: [`page ${index + 1}`] }))
}

/** What each open spread of a book holds, as short words: the story page's text, "blank", or which name. */
const spreadsOf = (pages: readonly StoryPage[]): string[][] => {
  const words = (spread: number, side: 'left' | 'right'): string => {
    const content = pageOnSide(spread, side, pages)
    return content.kind === 'story' ? content.page.paragraphs[0] : content.kind
  }
  const spreads: string[][] = []
  for (let spread = 1; spread <= lastBookPage(pages); spread++) spreads.push([words(spread, 'left'), words(spread, 'right')])
  return spreads
}

/** The page numbers printed on each open spread (null where a blank page prints none). */
const numbersOf = (pages: readonly StoryPage[]): (number | null)[][] => {
  const numbers: (number | null)[][] = []
  for (let spread = 1; spread <= lastBookPage(pages); spread++) numbers.push([bookPageNumber(spread, 'left', pages), bookPageNumber(spread, 'right', pages)])
  return numbers
}

describe('the new game book', () => {
  it('starts on the cover and ends on the names spread, two story pages a spread in between', () => {
    expect(BOOK_COVER_PAGE).toBe(0)
    expect(lastBookPage()).toBe(Math.ceil(NEW_GAME_BOOK_PAGES.length / 2) + 1)
    expect(isNamesPage(lastBookPage())).toBe(true)
    expect(isNamesPage(1)).toBe(false)
  })

  it('turns one page at a time and stops at both ends', () => {
    expect(nextBookPage(0)).toBe(1)
    expect(nextBookPage(lastBookPage())).toBe(lastBookPage())
    expect(previousBookPage(1)).toBe(0)
    expect(previousBookPage(0)).toBe(0)
  })

  it('turns pages with the arrow keys and ignores other keys', () => {
    expect(pageForBookKey(1, 'ArrowRight')).toBe(2)
    expect(pageForBookKey(1, 'ArrowLeft')).toBe(0)
    expect(pageForBookKey(1, 'a')).toBeNull()
  })

  it('trims the names and cuts them to the game’s limits', () => {
    const long = 'x'.repeat(50)
    expect(trimmedBookNames({ character: '  Ada  ', kingdom: ' Valdor ' })).toEqual({ character: 'Ada', kingdom: 'Valdor' })
    const cut = trimmedBookNames({ character: long, kingdom: long })
    expect(cut.character.length).toBe(PLAYER_NAME_MAX_LENGTH)
    expect(cut.kingdom.length).toBe(KINGDOM_NAME_MAX)
  })

  it('can only begin once both names are written', () => {
    expect(canBegin({ character: 'Ada', kingdom: '   ' })).toBe(false)
    expect(canBegin({ character: '', kingdom: 'Valdor' })).toBe(false)
    expect(canBegin({ character: ' Ada', kingdom: 'Valdor ' })).toBe(true)
  })

  it('says who the new game would start as, or nothing while a name is missing', () => {
    expect(beginLine({ character: ' Ada ', kingdom: ' Valdor ' })).toBe('Would start a new game as Ada of Valdor')
    expect(beginLine({ character: 'Ada', kingdom: '' })).toBeNull()
  })

  it('turns a leaf only between two open spreads, forward or back', () => {
    expect(leafTurnBetween(1, 2)).toBe('next')
    expect(leafTurnBetween(3, 2)).toBe('back')
    // Opening and closing the book swing the cover instead, and staying put turns nothing.
    expect(leafTurnBetween(BOOK_COVER_PAGE, 1)).toBeNull()
    expect(leafTurnBetween(1, BOOK_COVER_PAGE)).toBeNull()
    expect(leafTurnBetween(2, 2)).toBeNull()
  })

  it('lifts the leaf off one side and lands it on the other', () => {
    expect(liftingSide('next')).toBe('right')
    expect(landingSide('next')).toBe('left')
    expect(liftingSide('back')).toBe('left')
    expect(landingSide('back')).toBe('right')
  })

  it('numbers the pages two to a spread, starting at 1 on the first left page', () => {
    expect(bookPageNumber(1, 'left')).toBe(1)
    expect(bookPageNumber(1, 'right')).toBe(2)
    expect(bookPageNumber(lastBookPage(), 'right')).toBe(lastBookPage() * 2)
  })
})

describe('laying out a story of any length', () => {
  it('puts one story page on the left with a blank page facing it, then the names', () => {
    expect(spreadsOf(storyOf(1))).toEqual([
      ['page 1', 'blank'],
      ['character-name', 'kingdom-name'],
    ])
    expect(numbersOf(storyOf(1))).toEqual([
      [1, null],
      [3, 4],
    ])
  })

  it('fills one spread with two story pages', () => {
    expect(spreadsOf(storyOf(2))).toEqual([
      ['page 1', 'page 2'],
      ['character-name', 'kingdom-name'],
    ])
    expect(numbersOf(storyOf(2))).toEqual([
      [1, 2],
      [3, 4],
    ])
  })

  it('gives a lone last story page a blank facing page', () => {
    expect(spreadsOf(storyOf(3))).toEqual([
      ['page 1', 'page 2'],
      ['page 3', 'blank'],
      ['character-name', 'kingdom-name'],
    ])
    expect(numbersOf(storyOf(3))).toEqual([
      [1, 2],
      [3, null],
      [5, 6],
    ])
  })

  it('lays out five and eight pages the same way', () => {
    expect(spreadsOf(storyOf(5))).toEqual([
      ['page 1', 'page 2'],
      ['page 3', 'page 4'],
      ['page 5', 'blank'],
      ['character-name', 'kingdom-name'],
    ])
    expect(numbersOf(storyOf(5)).at(-1)).toEqual([7, 8])
    expect(spreadsOf(storyOf(8))).toHaveLength(5)
    expect(spreadsOf(storyOf(8))[3]).toEqual(['page 7', 'page 8'])
    expect(numbersOf(storyOf(8))).toEqual([
      [1, 2],
      [3, 4],
      [5, 6],
      [7, 8],
      [9, 10],
    ])
  })

  it('turns through every spread of a longer story and stops on the names', () => {
    const story = storyOf(5)
    expect(lastBookPage(story)).toBe(4)
    expect(isNamesPage(4, story)).toBe(true)
    expect(isNamesPage(3, story)).toBe(false)
    expect(nextBookPage(3, story)).toBe(4)
    expect(nextBookPage(4, story)).toBe(4)
    expect(pageForBookKey(4, 'ArrowRight', story)).toBe(4)
  })
})
