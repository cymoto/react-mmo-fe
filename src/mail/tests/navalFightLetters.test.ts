import { describe, expect, it } from 'vitest'
import { newInbox } from '../inbox'
import { isNavalFightLetter, letterForNavalFight, navalFightLetterTitle, withNavalFightLetter, withoutNavalFightLetter } from '../navalFightLetters'

describe('naval fight letters', () => {
  it('come unread and name their fight', () => {
    const inbox = withNavalFightLetter(newInbox(0, 1), { fight: 'n2', fightKind: 'seaFight', sentAt: 500 })
    const letter = letterForNavalFight(inbox, 'n2')
    expect(letter).toEqual({ kind: 'navalFight', id: 'm1', fight: 'n2', fightKind: 'seaFight', title: navalFightLetterTitle('seaFight'), sentAt: 500, read: false })
    expect(isNavalFightLetter(letter!)).toBe(true)
  })

  it('say what happened', () => {
    expect(navalFightLetterTitle('seaFight')).toBe('Pirates stopped your trade trip at sea')
    expect(navalFightLetterTitle('portRaid')).toBe('Pirates are raiding the port')
  })

  it('leave the inbox when their fight is over', () => {
    const inbox = withNavalFightLetter(newInbox(0, 1), { fight: 'n1', fightKind: 'portRaid', sentAt: 0 })
    expect(withoutNavalFightLetter(inbox, 'n1').letters).toEqual([])
    expect(withoutNavalFightLetter(inbox, 'n9')).toBe(inbox)
  })
})
