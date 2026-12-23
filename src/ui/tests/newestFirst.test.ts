import { describe, expect, it } from 'vitest'
import { newestFirst } from '../newestFirst'

type Letter = { id: number; kind: 'fight' | 'trade' }
const isFight = (letter: Letter): letter is Letter & { kind: 'fight' } => letter.kind === 'fight'

describe('newestFirst', () => {
  const letters: Letter[] = [
    { id: 1, kind: 'fight' },
    { id: 2, kind: 'trade' },
    { id: 3, kind: 'fight' },
  ]

  it('keeps one kind of letter, newest (last added) first', () => {
    expect(newestFirst(letters, isFight).map((letter) => letter.id)).toEqual([3, 1])
  })

  it('leaves the list it was given in its old order', () => {
    newestFirst(letters, isFight)
    expect(letters.map((letter) => letter.id)).toEqual([1, 2, 3])
  })
})
