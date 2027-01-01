/**
 * The content report over the real files: every kind of content (and every starter file) has no
 * mistakes. When one does, the failing test lists each mistake, one line naming the file, the
 * piece and the place in it, the same lines `npm run check-content` prints.
 */
import { describe, expect, it } from 'vitest'
import { contentReport, contentReportText, STARTER_FILES, type ContentArea } from '../contentReport'
import { PUBLIC_PICTURES } from '../knownFiles'

describe('every content file', () => {
  it.each(contentReport().map((area) => [area.name, area] as const))('%s: no mistakes (fix each line below)', (_name, area) => {
    // toEqual([]) prints every problem's message if there are any.
    expect(area.problems).toEqual([])
  })

  it('checks every starter file (so copying one always works)', () => {
    expect([...STARTER_FILES].sort()).toEqual(
      ['_template.json', 'bossQuest.json', 'bossQuestPinned.json', 'event.json', 'expeditionInside.json', 'expeditionSite.json', 'location.json', 'sharedChoice.json'].sort(),
    )
  })

  it('found the real pictures (so the picture checks really look)', () => {
    expect(PUBLIC_PICTURES.has('/art/events/wolves.png')).toBe(true)
  })
})

describe('the content report’s text', () => {
  const area = (name: string, problems: string[]): ContentArea => ({ name, readme: `${name}/README.md`, problems })

  it('ticks an area with no mistakes, and says so at the end', () => {
    expect(contentReportText([area('story', [])])).toBe('ok  story\n\nAll content checks passed.')
  })

  it('lists each mistake under its area, with where to read how to fix it, and the total', () => {
    const text = contentReportText([area('story', ['events.json, event "a": bad']), area('book', [])])
    expect(text.split('\n')).toEqual([
      '1 mistake(s)  story (how to: story/README.md)',
      '    events.json, event "a": bad',
      'ok  book',
      '',
      '1 mistake(s) in the content. Fix each line above (it names the file, the piece and the place in it).',
    ])
  })
})
