import { describe, expect, it } from 'vitest'
import { PLAYER_NAME_MAX_LENGTH } from '../../../../config/playerCharacter'
import { KINGDOM_NAME_MAX } from '../../../../map/mapActions'
import { NEW_GAME_BOOK_STORY } from '../../../../config/newGameBook'
import {
  BOOK_COVER_PAGE,
  beginLine,
  bookPageNumber,
  canBegin,
  isNamesPage,
  landingSide,
  lastBookPage,
  leafTurnBetween,
  liftingSide,
  nextBookPage,
  pageForBookKey,
  previousBookPage,
  trimmedBookNames,
} from '../newGameBook'

describe('the new game book', () => {
  it('starts on the cover and ends on the names spread, one spread per story page in between', () => {
    expect(BOOK_COVER_PAGE).toBe(0)
    expect(lastBookPage()).toBe(NEW_GAME_BOOK_STORY.length + 1)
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
    expect(bookPageNumber(3, 'left')).toBe(5)
    expect(bookPageNumber(lastBookPage(), 'right')).toBe(lastBookPage() * 2)
  })
})
