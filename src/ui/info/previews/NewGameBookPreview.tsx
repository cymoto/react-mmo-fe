/**
 * A preview of the new game book: a big closed book whose leather cover swings open (a CSS 3D
 * turn), then story pages you turn with Next and Back (or the arrow keys), and a last spread
 * where you write your character's name and your kingdom's name. Begin only shows what would be
 * sent; nothing is saved. It isn't part of starting a new game yet.
 *
 * The rules (which page, turning, the names) are in newGameBook.ts; the story's pages are a plain
 * list in src/config/newGameBook.ts (how to add one: src/config/newGameBook.README.md); the look
 * and the animations are in previews.css.
 *
 * The parts are in their own files beside this one: BookPages.tsx (the parchment pages),
 * BookNamePages.tsx (the names spread and its words) and BookTurning.tsx (the cover and the
 * turning leaf).
 */
import { useState, type FormEvent, type KeyboardEvent } from 'react'
import { classNames } from '../../shared/classNames'
import { NamesSpread } from './BookNamePages'
import { StorySpreadSides } from './BookPages'
import { BookCover, FIRST_SPREAD, TurningLeaf, type PageTurn } from './BookTurning'
import { BOOK_COVER_PAGE, beginLine, isNamesPage, leafTurnBetween, nextBookPage, pageForBookKey, previousBookPage, type BookNames } from './newGameBook'

export const NewGameBookPreview = () => {
  // Screen state only (useState): the open page, the names written so far, the leaf turning, and Begin's line.
  const [page, setPage] = useState(BOOK_COVER_PAGE)
  const [names, setNames] = useState<BookNames>({ character: '', kingdom: '' })
  const [turn, setTurn] = useState<PageTurn | null>(null)
  const [begun, setBegun] = useState<string | null>(null)

  /** Opens the given page. Turning between two open spreads plays a leaf; the cover plays its own swing. */
  const turnTo = (target: number) => {
    if (target === page) return
    const way = leafTurnBetween(page, target)
    setTurn(way ? { way, from: page, id: (turn?.id ?? 0) + 1 } : null)
    setPage(target)
    setBegun(null)
  }

  /** Called when a leaf has landed: drops it, unless a newer turn has already replaced it. */
  const finishTurn = (id: number) => {
    setTurn((current) => (current?.id === id ? null : current))
  }

  // Arrow keys turn pages, except while typing in a name box, where they move the cursor.
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.target instanceof HTMLInputElement) return
    const target = pageForBookKey(page, event.key)
    if (target === null) return
    event.preventDefault()
    turnTo(target)
  }

  // Enter in a name box, or on Begin, sends the form; the preview just shows what it would do.
  const begin = (event: FormEvent) => {
    event.preventDefault()
    setBegun(beginLine(names))
  }

  const isOpen = page !== BOOK_COVER_PAGE
  // While the book is closed (or closing), the first spread waits under the cover.
  const shownSpread = Math.max(page, FIRST_SPREAD)
  return (
    <div className="book-stage" tabIndex={0} onKeyDown={onKeyDown} aria-label="New game book. Arrow keys turn the pages." data-testid="new-game-book">
      <div className={classNames('book', isOpen && 'book-open')}>
        <div className="book-spread" aria-hidden={!isOpen}>
          {/* Keyed by the spread shown, so with reduce motion on each new spread fades in (see previews.css). */}
          <div className="book-spread-pages" key={shownSpread}>
            {isNamesPage(shownSpread) ? <NamesSpread names={names} onChange={setNames} onBegin={begin} /> : <StorySpreadSides page={shownSpread} />}
          </div>
        </div>
        <BookCover names={names} />
        {turn && <TurningLeaf key={turn.id} turn={turn} to={page} names={names} onLanded={() => finishTurn(turn.id)} />}
      </div>
      <BookControls page={page} onTurn={turnTo} />
      {begun && (
        <p className="book-begun" role="status" data-testid="book-begun">
          {begun}
        </p>
      )}
    </div>
  )
}

/** Back and Next under the book. On the cover, Next reads "Open the book"; on the names spread there's no Next. */
const BookControls = ({ page, onTurn }: { page: number; onTurn: (page: number) => void }) => {
  const onCover = page === BOOK_COVER_PAGE
  return (
    <div className="button-row book-controls">
      <button type="button" className="small-button" disabled={onCover} onClick={() => onTurn(previousBookPage(page))}>
        {page === 1 ? 'Close the book' : 'Back'}
      </button>
      {!isNamesPage(page) && (
        <button type="button" className="small-button" onClick={() => onTurn(nextBookPage(page))} data-testid="book-next">
          {onCover ? 'Open the book' : 'Next'}
        </button>
      )}
    </div>
  )
}
