/**
 * The new game book's moving parts (see NewGameBookPreview.tsx): the leather cover that swings
 * open, and the leaf that turns over between two spreads. Both show copies of pages
 * (PagePicture) that can't be typed in or clicked. The animations are in previews.css.
 */
import { NEW_GAME_BOOK_SUBTITLE, NEW_GAME_BOOK_TITLE } from '../../../config/newGameBook'
import { CharacterNamePage, KingdomNamePage } from './BookNamePages'
import { StorySide } from './BookPages'
import { BOOK_COVER_PAGE, landingSide, liftingSide, nextBookPage, pageOnSide, type BookNames, type BookSide, type TurnWay } from './newGameBook'

/**
 * A page turn that is playing: which way, the page it turns from, and a number that changes every
 * turn. The number is the turning leaf's React `key`, so each turn draws a fresh leaf and its CSS
 * animation plays again.
 */
export interface PageTurn {
  way: TurnWay
  from: number
  id: number
}

/** The first open spread: the one under the cover, whose left page is printed on the cover's inside. */
export const FIRST_SPREAD = nextBookPage(BOOK_COVER_PAGE)

/**
 * The leather cover: the title on the front, and on the back (the inside) the first spread's left
 * page. It swings open to the left, so that page arrives with the cover, as in a real book.
 * `inert` keeps the copy of the page out of reach of clicks and the Tab key.
 */
export const BookCover = ({ names }: { names: BookNames }) => {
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
export const TurningLeaf = ({ turn, to, names, onLanded }: { turn: PageTurn; to: number; names: BookNames; onLanded: () => void }) => {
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
