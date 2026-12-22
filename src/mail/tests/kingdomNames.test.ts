import { describe, expect, it } from 'vitest'
import { KINGDOM_NAME_ENDS, KINGDOM_NAME_STARTS } from '../../config/mail'
import { SeededDice } from '../../core/random'
import { rollKingdomName } from '../kingdomNames'

describe('kingdom names', () => {
  it('are one start and one end from the config', () => {
    const name = rollKingdomName(new SeededDice(7))
    const start = KINGDOM_NAME_STARTS.find((part) => name.startsWith(part))
    expect(start).toBeDefined()
    expect(KINGDOM_NAME_ENDS).toContain(name.slice(start!.length))
  })

  it('come out the same for the same seed', () => {
    expect(rollKingdomName(new SeededDice(3))).toBe(rollKingdomName(new SeededDice(3)))
  })
})
