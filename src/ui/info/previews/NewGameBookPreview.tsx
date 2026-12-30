/**
 * A preview of the new game book: a big closed book whose leather cover swings open (a CSS 3D
 * turn), then story pages you turn with Next and Back (or the arrow keys), and a last spread
 * where you write your character's name and your kingdom's name. Begin only shows what would be
 * sent; nothing is saved. It isn't part of starting a new game yet.
 *
 * The rules (which page, turning, the names) are in newGameBook.ts; the words are in
 * src/config/newGameBook.ts; the look and the animations are in previews.css.
 */
import { useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react'
import { NEW_GAME_BOOK_STORY, NEW_GAME_BOOK_SUBTITLE, NEW_GAME_BOOK_TITLE } from '../../../config/newGameBook'
import { PLAYER_NAME_MAX_LENGTH } from '../../../config/playerCharacter'
import { KINGDOM_NAME_MAX } from '../../../map/mapActions'
import { classNames } from '../../shared/classNames'
import {
  BOOK_COVER_PAGE,
  beginLine,
  canBegin,
  isNamesPage,
  lastBookPage,
  nextBookPage,
  pageForBookKey,
  previousBookPage,
  type BookNames,
} from './newGameBook'

/**
 * A page turn that is playing: which way, and a number that changes every turn. The number is
 * the turning leaf's React `key`, so each turn draws a fresh leaf and its CSS animation plays again.
 */
interface PageTurn {
  way: 'next' | 'back'
  id: number
}

export const NewGameBookPreview = () => {
  // Screen state only (useState): the open page, the names written so far, the leaf turning, and Begin's line.
  const [page, setPage] = useState(BOOK_COVER_PAGE)
  const [names, setNames] = useState<BookNames>({ character: '', kingdom: '' })
  const [turn, setTurn] = useState<PageTurn | null>(null)
  const [begun, setBegun] = useState<string | null>(null)

  /** Opens the given page. Turning between two open spreads plays a leaf; the cover plays its own swing. */
  const turnTo = (target: number) => {
    if (target === page) return
    const bothOpen = page !== BOOK_COVER_PAGE && target !== BOOK_COVER_PAGE
    if (bothOpen) setTurn({ way: target > page ? 'next' : 'back', id: (turn?.id ?? 0) + 1 })
    setPage(target)
    setBegun(null)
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
  const shownSpread = Math.max(page, 1)
  return (
    <div className="book-stage" tabIndex={0} onKeyDown={onKeyDown} aria-label="New game book. Arrow keys turn the pages." data-testid="new-game-book">
      <div className={classNames('book', isOpen && 'book-open')}>
        <div className="book-spread" aria-hidden={!isOpen}>
          {/* Keyed by the spread shown, so with reduce motion on each new spread fades in (see previews.css). */}
          <div className="book-spread-pages" key={shownSpread}>
            {isNamesPage(page) ? <NamesSpread names={names} onChange={setNames} onBegin={begin} /> : <StorySpreadPages spreadIndex={shownSpread - 1} />}
          </div>
        </div>
        <BookCover />
        {turn && <div key={turn.id} className={`book-leaf book-leaf-${turn.way}`} aria-hidden="true" />}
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

/** The leather cover: the title on the front, the plain inside board on the back. It swings open to the left. */
const BookCover = () => {
  return (
    <div className="book-cover" aria-hidden="true">
      <div className="book-cover-front">
        <div className="book-cover-frame">
          <h3 className="book-title">{NEW_GAME_BOOK_TITLE}</h3>
          <p className="book-subtitle">{NEW_GAME_BOOK_SUBTITLE}</p>
        </div>
      </div>
      <div className="book-cover-back" />
    </div>
  )
}

/** One open spread of the story: two parchment pages of paragraphs, with page numbers at the foot. */
const StorySpreadPages = ({ spreadIndex }: { spreadIndex: number }) => {
  const spread = NEW_GAME_BOOK_STORY[spreadIndex]
  return (
    <>
      <BookPage number={spreadIndex * 2 + 1}>
        {spread.left.map((text) => (
          <p key={text}>{text}</p>
        ))}
      </BookPage>
      <BookPage number={spreadIndex * 2 + 2}>
        {spread.right.map((text) => (
          <p key={text}>{text}</p>
        ))}
      </BookPage>
    </>
  )
}

/** One parchment page with its page number. */
const BookPage = ({ number, children }: { number: number; children: ReactNode }) => {
  return (
    <div className="book-page">
      <div className="book-page-text">{children}</div>
      <span className="book-page-number">{number}</span>
    </div>
  )
}

/** The last spread: write your name on the left page and your kingdom's on the right, then Begin. */
const NamesSpread = ({ names, onChange, onBegin }: { names: BookNames; onChange: (names: BookNames) => void; onBegin: (event: FormEvent) => void }) => {
  const lastNumber = (lastBookPage() - 1) * 2
  return (
    // display: contents in the CSS lets the form's two pages sit side by side like any spread.
    <form className="book-names" onSubmit={onBegin}>
      <BookPage number={lastNumber + 1}>
        <p>Here begins the chronicle of</p>
        <HandwrittenName
          label="Your character's name"
          value={names.character}
          maxLength={PLAYER_NAME_MAX_LENGTH}
          onChange={(character) => onChange({ ...names, character })}
        />
        <p>who came to the empty castle when the dead began to walk.</p>
      </BookPage>
      <BookPage number={lastNumber + 2}>
        <p>Keeper of the kingdom of</p>
        <HandwrittenName
          label="Your kingdom's name"
          value={names.kingdom}
          maxLength={KINGDOM_NAME_MAX}
          onChange={(kingdom) => onChange({ ...names, kingdom })}
        />
        <button type="submit" className="book-begin" disabled={!canBegin(names)} data-testid="book-begin">
          Begin
        </button>
      </BookPage>
    </form>
  )
}

/** A name box drawn as ink on a ruled line, so it reads as writing in the book. */
const HandwrittenName = ({ label, value, maxLength, onChange }: { label: string; value: string; maxLength: number; onChange: (value: string) => void }) => {
  return (
    <label className="book-name">
      <span className="book-name-label">{label}</span>
      <input className="book-ink" value={value} maxLength={maxLength} placeholder="write here" onChange={(event) => onChange(event.target.value)} />
    </label>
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
