/**
 * The story book's data check: looks over the story pages in src/config/newGameBook.ts and lists
 * every problem in plain words (an empty page or paragraph, a page too long to fit, a picture with
 * no file). Its test (tests/storyBookCheck.test.ts) fails with that list, so a mistake in the story
 * shows up as a clear message instead of a broken-looking book.
 *
 * Plain functions with no React. Whether a picture's file exists is asked through `pictureExists`,
 * so the check itself never touches the disk.
 */
import { STORY_PAGE_MAX_LETTERS, STORY_PICTURE_LETTERS, STORY_TITLE_LETTERS, type StoryPage } from '../../../config/newGameBook'

/** Says whether a picture's site path (like '/art/book/castle.png') has a file in public/. */
export type PictureExists = (path: string) => boolean

/** True when a string is empty or only spaces. */
const isBlank = (text: string): boolean => text.trim().length === 0

/** How much room a page takes, in letters: its paragraphs' letters, plus a title's and a picture's room (see the config). */
export const storyPageLetters = (page: StoryPage): number => {
  const words = page.paragraphs.reduce((total, paragraph) => total + paragraph.length, 0)
  const title = page.title === undefined ? 0 : STORY_TITLE_LETTERS
  const picture = page.picture === undefined ? 0 : STORY_PICTURE_LETTERS
  return words + title + picture
}

/** The problems with the page's words: no paragraphs, an empty title, empty paragraphs. */
const wordProblems = (page: StoryPage, name: string): string[] => {
  if (page.paragraphs.length === 0) return [`${name} has no paragraphs.`]
  const problems: string[] = []
  if (page.title !== undefined && isBlank(page.title)) problems.push(`${name} has an empty title (leave title out instead).`)
  page.paragraphs.forEach((paragraph, index) => {
    if (isBlank(paragraph)) problems.push(`${name}, paragraph ${index + 1} is empty.`)
  })
  return problems
}

/** The problem with the page's length, if it's too long to fit. */
const lengthProblems = (page: StoryPage, name: string): string[] => {
  const letters = storyPageLetters(page)
  if (letters <= STORY_PAGE_MAX_LETTERS) return []
  return [`${name} is too long to fit: ${letters} letters, the most is ${STORY_PAGE_MAX_LETTERS} (STORY_PAGE_MAX_LETTERS). Split it into two pages.`]
}

/** The problem with the page's picture, if it has one with no file. */
const pictureProblems = (page: StoryPage, name: string, pictureExists: PictureExists): string[] => {
  if (page.picture === undefined || pictureExists(page.picture)) return []
  return [`${name}'s picture ${page.picture} has no file: put it at public${page.picture}.`]
}

/** Every problem with one story page (its number counts from 1), or an empty list. */
const storyPageProblems = (page: StoryPage, number: number, pictureExists: PictureExists): string[] => {
  const name = `Story page ${number}`
  return [...wordProblems(page, name), ...lengthProblems(page, name), ...pictureProblems(page, name, pictureExists)]
}

/** Every problem with the whole story, in page order, or an empty list when it's all fine. */
export const storyBookProblems = (pages: readonly StoryPage[], pictureExists: PictureExists): string[] => {
  if (pages.length === 0) return ['The story has no pages: add one to NEW_GAME_BOOK_PAGES in src/config/newGameBook.ts.']
  return pages.flatMap((page, index) => storyPageProblems(page, index + 1, pictureExists))
}
