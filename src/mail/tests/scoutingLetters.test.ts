/**
 * Scouting letters (n): one comes to the Mail when a scouting party gets back. The inbox keeps only
 * the newest few, so they don't pile up forever.
 */
import { describe, expect, it } from 'vitest'
import { SCOUTING_LETTERS_KEPT } from '../../config/scoutingParties'
import { newInbox } from '../inbox'
import { isScoutingLetter, withScoutingLetter, type ScoutingNews } from '../scoutingLetters'

const news = (sentAt: number): ScoutingNews => ({ title: 'Your scouting party is back', lines: ['They made it.'], outcome: 'success', resource: 'arrows', amount: 30, sentAt })

describe('scouting letters', () => {
  it('adds an unread letter with the news', () => {
    const inbox = withScoutingLetter(newInbox(0, 1), news(5))
    expect(inbox.letters).toEqual([{ kind: 'scouting', id: 'm1', title: 'Your scouting party is back', lines: ['They made it.'], outcome: 'success', resource: 'arrows', amount: 30, sentAt: 5, read: false }])
    expect(isScoutingLetter(inbox.letters[0])).toBe(true)
  })

  it('keeps only the newest few scouting letters', () => {
    let inbox = newInbox(0, 1)
    for (let sent = 1; sent <= SCOUTING_LETTERS_KEPT + 2; sent++) inbox = withScoutingLetter(inbox, news(sent))
    const kept = inbox.letters.filter(isScoutingLetter)
    expect(kept).toHaveLength(SCOUTING_LETTERS_KEPT)
    expect(kept[0].sentAt).toBe(3)
  })
})
