import { describe, expect, it } from 'vitest'
import { INCANTATION_WORDS, WORDS_PER_CAST } from '../../../config/castingGame'
import { incantationFor, incantationLetters } from '../incantation'
import { makeTestBattle } from '../../tests/testBattle'
import { makeTestUnit } from '../../tests/testUnit'

const mage = makeTestUnit({ id: 'a1', name: 'Mira', spells: ['firebolt'] })
const battle = makeTestBattle([mage])

describe('incantationFor', () => {
  it('picks four different words from the config’s list', () => {
    const words = incantationFor(battle, 'a1', 'firebolt')
    expect(words).toHaveLength(WORDS_PER_CAST)
    expect(new Set(words).size).toBe(WORDS_PER_CAST)
    for (const word of words) expect(INCANTATION_WORDS).toContain(word)
  })

  it('gives the same words for the same battle, caster and spell (so the screen and the rules agree)', () => {
    expect(incantationFor(battle, 'a1', 'firebolt')).toEqual(incantationFor(battle, 'a1', 'firebolt'))
  })

  it('changes the words as the battle goes on', () => {
    const turns = [1, 2, 3, 4, 5].map((turn) => incantationFor({ ...battle, turn }, 'a1', 'firebolt').join(' '))
    expect(new Set(turns).size).toBeGreaterThan(1)
  })
})

describe('incantationLetters', () => {
  it('counts the letters to type, without the gaps between words', () => {
    expect(incantationLetters(['ignis', 'nox'])).toBe(8)
  })
})
