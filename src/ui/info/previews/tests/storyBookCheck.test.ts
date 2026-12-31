import { describe, expect, it } from 'vitest'
import { NEW_GAME_BOOK_PAGES, STORY_PAGE_MAX_LETTERS, STORY_PICTURE_LETTERS, STORY_TITLE_LETTERS, type StoryPage } from '../../../../config/newGameBook'
import { storyBookProblems, storyPageLetters } from '../storyBookCheck'

/**
 * Every picture in public/, as site paths like "/art/book/castle.png".
 * import.meta.glob is a Vite feature that lists files matching a pattern.
 */
const PICTURES = new Set(Object.keys(import.meta.glob('../../../../../public/**/*.{png,svg,jpg,jpeg,gif,webp}')).map((path) => path.replace('../../../../../public', '')))

/** Only these made-up pictures "exist" in the checks below. */
const fakePictureExists = (path: string): boolean => path === '/art/book/castle.png'

describe('the story book data check', () => {
  it('passes the real story: fix the page it names in src/config/newGameBook.ts if this fails', () => {
    expect(storyBookProblems(NEW_GAME_BOOK_PAGES, (path) => PICTURES.has(path))).toEqual([])
  })

  it('passes a good page, with or without a title and a picture', () => {
    const pages: StoryPage[] = [{ paragraphs: ['Once.'] }, { title: 'The castle', paragraphs: ['Twice.'], picture: '/art/book/castle.png' }]
    expect(storyBookProblems(pages, fakePictureExists)).toEqual([])
  })

  it('needs at least one page', () => {
    expect(storyBookProblems([], fakePictureExists)).toEqual(['The story has no pages: add one to NEW_GAME_BOOK_PAGES in src/config/newGameBook.ts.'])
  })

  it('names an empty page', () => {
    expect(storyBookProblems([{ paragraphs: ['Fine.'] }, { paragraphs: [] }], fakePictureExists)).toEqual(['Story page 2 has no paragraphs.'])
  })

  it('names an empty paragraph and an empty title', () => {
    expect(storyBookProblems([{ title: ' ', paragraphs: ['Fine.', '   '] }], fakePictureExists)).toEqual([
      'Story page 1 has an empty title (leave title out instead).',
      'Story page 1, paragraph 2 is empty.',
    ])
  })

  it('names a page too long to fit, with how long it is and the limit', () => {
    const long = 'x'.repeat(STORY_PAGE_MAX_LETTERS + 1)
    expect(storyBookProblems([{ paragraphs: [long] }], fakePictureExists)).toEqual([
      `Story page 1 is too long to fit: ${STORY_PAGE_MAX_LETTERS + 1} letters, the most is ${STORY_PAGE_MAX_LETTERS} (STORY_PAGE_MAX_LETTERS). Split it into two pages.`,
    ])
  })

  it('counts a title and a picture as room taken on the page', () => {
    expect(storyPageLetters({ paragraphs: ['abc', 'de'] })).toBe(5)
    expect(storyPageLetters({ title: 'Hi', paragraphs: ['abc'], picture: '/art/book/castle.png' })).toBe(3 + STORY_TITLE_LETTERS + STORY_PICTURE_LETTERS)
  })

  it('names a picture whose file is missing, and where to put it', () => {
    expect(storyBookProblems([{ paragraphs: ['Fine.'], picture: '/art/book/nope.png' }], fakePictureExists)).toEqual([
      "Story page 1's picture /art/book/nope.png has no file: put it at public/art/book/nope.png.",
    ])
  })
})
