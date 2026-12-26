import { describe, expect, it } from 'vitest'
import { removeOne } from '../stash'

describe('removeOne', () => {
  it('takes out only the first copy of the item, keeping the rest in order', () => {
    expect(removeOne(['sword', 'bow', 'sword'], 'sword')).toEqual(['bow', 'sword'])
  })

  it('never changes the list it was given', () => {
    const stash = ['copper', 'gold'] as const
    removeOne(stash, 'gold')
    expect(stash).toEqual(['copper', 'gold'])
  })
})
