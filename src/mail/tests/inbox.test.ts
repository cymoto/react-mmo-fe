import { describe, expect, it } from 'vitest'
import { createNewGame } from '../../core/gameState'
import { findLetter, markAllRead, newInbox, unreadCount, withoutExpired, withoutLetter, type Inbox } from '../inbox'
import { makeTestOffer } from './testOffer'

/** An inbox at time 0 holding letters with these ids. */
function inboxWith(...ids: string[]): Inbox {
  return { ...newInbox(0, 1), letters: ids.map((id) => makeTestOffer({ id })) }
}

/** The ids of the inbox's letters, in order. */
const idsIn = (inbox: Inbox) => inbox.letters.map((letter) => letter.id)

describe('the inbox', () => {
  it('starts empty, with its clock at the start time', () => {
    const inbox = newInbox(5000, 42)
    expect(inbox.letters).toEqual([])
    expect(inbox.clock).toBe(5000)
    expect(inbox.nextLetterNumber).toBe(1)
    expect(inbox.seed).toBe(42)
  })

  it('keeps its seed as a whole number from 0 up, like the dice do', () => {
    expect(newInbox(0, -1).seed).toBe(4_294_967_295)
  })

  it('is in a new game', () => {
    expect(createNewGame(1000).mail.letters).toEqual([])
  })
})

describe('read and unread letters', () => {
  it('counts the letters not read yet', () => {
    const inbox = { ...newInbox(0, 1), letters: [makeTestOffer({ id: 'm1' }), makeTestOffer({ id: 'm2', read: true }), makeTestOffer({ id: 'm3' })] }
    expect(unreadCount(inbox)).toBe(2)
  })

  it('can mark every letter read', () => {
    expect(unreadCount(markAllRead(inboxWith('m1', 'm2')))).toBe(0)
  })
})

describe('finding and removing letters', () => {
  it('finds a letter by id, or nothing for an id that isn’t there', () => {
    const inbox = inboxWith('m1', 'm2')
    expect(findLetter(inbox, 'm2')).toBe(inbox.letters[1])
    expect(findLetter(inbox, 'm9')).toBeUndefined()
  })

  it('takes one letter out and keeps the rest in order', () => {
    expect(idsIn(withoutLetter(inboxWith('m1', 'm2', 'm3'), 'm2'))).toEqual(['m1', 'm3'])
  })

  it('takes out the offers that have run out by a time, including one that runs out right then', () => {
    const inbox = { ...newInbox(0, 1), letters: [makeTestOffer({ id: 'soon', expiresAt: 100 }), makeTestOffer({ id: 'later', expiresAt: 200 })] }
    expect(idsIn(withoutExpired(inbox, 99))).toEqual(['soon', 'later'])
    expect(idsIn(withoutExpired(inbox, 100))).toEqual(['later'])
  })
})
