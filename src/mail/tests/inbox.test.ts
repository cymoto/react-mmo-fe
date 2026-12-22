import { describe, expect, it } from 'vitest'
import { createNewGame } from '../../core/gameState'
import { markAllRead, newInbox, unreadCount } from '../inbox'
import { makeTestOffer } from './testOffer'

describe('the inbox', () => {
  it('starts empty, with its clock at the start time', () => {
    const inbox = newInbox(5000, 42)
    expect(inbox.letters).toEqual([])
    expect(inbox.clock).toBe(5000)
    expect(inbox.nextLetterNumber).toBe(1)
  })

  it('is in a new game', () => {
    expect(createNewGame(1000).mail.letters).toEqual([])
  })

  it('counts the letters not read yet', () => {
    const inbox = { ...newInbox(0, 1), letters: [makeTestOffer({ id: 'm1' }), makeTestOffer({ id: 'm2', read: true }), makeTestOffer({ id: 'm3' })] }
    expect(unreadCount(inbox)).toBe(2)
  })

  it('can mark every letter read', () => {
    const inbox = { ...newInbox(0, 1), letters: [makeTestOffer({ id: 'm1' }), makeTestOffer({ id: 'm2' })] }
    expect(unreadCount(markAllRead(inbox))).toBe(0)
  })
})
