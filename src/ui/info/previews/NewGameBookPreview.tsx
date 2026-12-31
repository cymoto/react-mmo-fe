/**
 * A preview of the new game book: a big closed book whose leather cover swings open (a CSS 3D
 * turn), then story pages you turn with Next and Back (or the arrow keys), and a last spread
 * where you write your character's name and your kingdom's name. Begin only shows what would be
 * sent; nothing is saved. It isn't part of starting a new game yet.
 *
 * The rules (which page, turning, the names) are in newGameBook.ts; the story's pages are a plain
 * list in src/config/newGameBook.ts (how to add one: src/config/newGameBook.README.md); the look
 * and the animations are in previews.css.
 */
import { useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react'
import { NEW_GAME_BOOK_SUBTITLE, NEW_GAME_BOOK_TITLE, type StoryPage } from '../../../config/newGameBook'
import { PLAYER_NAME_MAX_LENGTH } from '../../../config/playerCharacter'
import { KINGDOM_NAME_MAX } from '../../../map/mapActions'
import { classNames } from '../../shared/classNames'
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
  pageOnSide,
  previousBookPage,
  type BookNames,
  type BookSide,
  type TurnWay,
} from './newGameBook'

/**
 * A page turn that is playing: which way, the page it turns from, and a number that changes every
 * turn. The number is the turning leaf's React `key`, so each turn draws a fresh leaf and its CSS
 * animation plays again.
 */
interface PageTurn {
  way: TurnWay
  from: number
  id: number
}

/** The first open spread: the one under the cover, whose left page is printed on the cover's inside. */
const FIRST_SPREAD = nextBookPage(BOOK_COVER_PAGE)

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

/**
 * The leather cover: the title on the front, and on the back (the inside) the first spread's left
 * page. It swings open to the left, so that page arrives with the cover, as in a real book.
 * `inert` keeps the copy of the page out of reach of clicks and the Tab key.
 */
const BookCover = ({ names }: { names: BookNames }) => {
  return (
    <div className="book-cover" aria-hidden="true" inert>
      <div className="book-cover-front">
        <div className="book-cover-frame">
          <h3 className="book-title">{NEW_GAME_BOOK_TITLE}</h3>
          <p className="book-subtitle">{NEW_GAME_BOOK_SUBTITLE}</p>
        </div>
      </div>
      <div className="book-cover-back">
        <PagePicture page={FIRST_SPREAD} side="left" names={names} />
      </div>
    </div>
  )
}

/**
 * One page turn, drawn over the new spread (which is already in place underneath):
 * - the old page on the side the leaf lands on stays in view until the leaf covers it, and
 * - the leaf itself has the old page on its front and the new page on its back, so it lifts the
 *   old page off one side and lays the new one down on the other.
 * When the leaf's animation ends both go away, and the new spread beneath looks just the same.
 */
const TurningLeaf = ({ turn, to, names, onLanded }: { turn: PageTurn; to: number; names: BookNames; onLanded: () => void }) => {
  const lands = landingSide(turn.way)
  return (
    <>
      <div className={`book-under book-under-${lands}`} aria-hidden="true" inert>
        <PagePicture page={turn.from} side={lands} names={names} />
      </div>
      <div className={`book-leaf book-leaf-${turn.way}`} aria-hidden="true" inert onAnimationEnd={(event) => event.target === event.currentTarget && onLanded()}>
        <div className="book-leaf-face-front">
          <PagePicture page={turn.from} side={liftingSide(turn.way)} names={names} />
        </div>
        <div className="book-leaf-face-back">
          <PagePicture page={to} side={lands} names={names} />
        </div>
      </div>
    </>
  )
}

/** A copy of one side of an open spread, for the cover's inside and the turning leaf. You can't type in it. */
const PagePicture = ({ page, side, names }: { page: number; side: BookSide; names: BookNames }) => {
  const content = pageOnSide(page, side)
  if (content.kind === 'character-name') return <CharacterNamePage names={names} />
  if (content.kind === 'kingdom-name') return <KingdomNamePage names={names} />
  return <StorySide page={page} side={side} />
}

/** One open spread of the story: two parchment pages, with page numbers at the foot. */
const StorySpreadSides = ({ page }: { page: number }) => {
  return (
    <>
      <StorySide page={page} side="left" />
      <StorySide page={page} side="right" />
    </>
  )
}

/** One side of a story spread: a story page from the config, or a blank page facing a lone last one. */
const StorySide = ({ page, side }: { page: number; side: BookSide }) => {
  const content = pageOnSide(page, side)
  return (
    <BookPage number={bookPageNumber(page, side)} side={side}>
      {content.kind === 'story' && <StoryPageWords page={content.page} />}
    </BookPage>
  )
}

/**
 * A story page's title, picture and paragraphs, each only if the page has it. The picture is only
 * decoration (alt=""), so screen readers skip it and read the words.
 */
const StoryPageWords = ({ page }: { page: StoryPage }) => {
  return (
    <>
      {page.title && <h4 className="book-page-title">{page.title}</h4>}
      {page.picture && <img className="book-picture" src={page.picture} alt="" />}
      {/* Keyed by place, since two paragraphs could have the same words. */}
      {page.paragraphs.map((text, index) => (
        <p key={index}>{text}</p>
      ))}
    </>
  )
}

/** One parchment page with its page number (none on a blank page). The side picks which edge darkens toward the spine. */
const BookPage = ({ number, side, children }: { number: number | null; side: BookSide; children?: ReactNode }) => {
  return (
    <div className={`book-page book-page-${side}`}>
      <div className="book-page-text">{children}</div>
      {number !== null && <span className="book-page-number">{number}</span>}
    </div>
  )
}

/** The last spread: write your name on the left page and your kingdom's on the right, then Begin. */
const NamesSpread = ({ names, onChange, onBegin }: { names: BookNames; onChange: (names: BookNames) => void; onBegin: (event: FormEvent) => void }) => {
  return (
    // display: contents in the CSS lets the form's two pages sit side by side like any spread.
    <form className="book-names" onSubmit={onBegin}>
      <CharacterNamePage names={names} onChange={onChange} />
      <KingdomNamePage names={names} onChange={onChange} />
    </form>
  )
}

/** The names spread's left page, where you write your character's name. Without onChange it's only a picture of the page. */
const CharacterNamePage = ({ names, onChange }: { names: BookNames; onChange?: (names: BookNames) => void }) => {
  return (
    <BookPage number={bookPageNumber(lastBookPage(), 'left')} side="left">
      <p>Here begins the chronicle of</p>
      <HandwrittenName
        label="Your character's name"
        value={names.character}
        maxLength={PLAYER_NAME_MAX_LENGTH}
        onChange={onChange && ((character) => onChange({ ...names, character }))}
      />
      <p>who came to the empty castle when the dead began to walk.</p>
    </BookPage>
  )
}

/** The names spread's right page: your kingdom's name and Begin. Without onChange it's only a picture of the page. */
const KingdomNamePage = ({ names, onChange }: { names: BookNames; onChange?: (names: BookNames) => void }) => {
  return (
    <BookPage number={bookPageNumber(lastBookPage(), 'right')} side="right">
      <p>Keeper of the kingdom of</p>
      <HandwrittenName
        label="Your kingdom's name"
        value={names.kingdom}
        maxLength={KINGDOM_NAME_MAX}
        onChange={onChange && ((kingdom) => onChange({ ...names, kingdom }))}
      />
      {onChange ? (
        <button type="submit" className="book-begin" disabled={!canBegin(names)} data-testid="book-begin">
          Begin
        </button>
      ) : (
        <button type="button" className="book-begin" disabled={!canBegin(names)} tabIndex={-1}>
          Begin
        </button>
      )}
    </BookPage>
  )
}

/** A name box drawn as ink on a ruled line, so it reads as writing in the book. Without onChange it can't be typed in. */
const HandwrittenName = ({ label, value, maxLength, onChange }: { label: string; value: string; maxLength: number; onChange?: (value: string) => void }) => {
  return (
    <label className="book-name">
      <span className="book-name-label">{label}</span>
      <input
        className="book-ink"
        value={value}
        maxLength={maxLength}
        placeholder="write here"
        readOnly={!onChange}
        tabIndex={onChange ? undefined : -1}
        onChange={onChange && ((event) => onChange(event.target.value))}
      />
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
