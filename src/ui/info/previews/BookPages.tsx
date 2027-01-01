/**
 * The new game book's parchment pages (see NewGameBookPreview.tsx): a story spread's two sides,
 * each with its title, picture and paragraphs from src/config/newGameBook.ts, and the page
 * number at the foot. The look is in previews.css.
 */
import type { ReactNode } from 'react'
import type { StoryPage } from '../../../config/newGameBook'
import { bookPageNumber, pageOnSide, type BookSide } from './newGameBook'

/** One open spread of the story: two parchment pages, with page numbers at the foot. */
export const StorySpreadSides = ({ page }: { page: number }) => {
  return (
    <>
      <StorySide page={page} side="left" />
      <StorySide page={page} side="right" />
    </>
  )
}

/** One side of a story spread: a story page from the config, or a blank page facing a lone last one. */
export const StorySide = ({ page, side }: { page: number; side: BookSide }) => {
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
export const BookPage = ({ number, side, children }: { number: number | null; side: BookSide; children?: ReactNode }) => {
  return (
    <div className={`book-page book-page-${side}`}>
      <div className="book-page-text">{children}</div>
      {number !== null && <span className="book-page-number">{number}</span>}
    </div>
  )
}
