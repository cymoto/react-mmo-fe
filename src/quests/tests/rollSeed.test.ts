import { describe, expect, it } from 'vitest'
import { SeededDice } from '../../core/random'
import { rollSeed } from '../rollSeed'

describe('rollSeed', () => {
  it('rolls a whole number that fits in 32 bits, the same one from the same dice, with one roll', () => {
    for (let seed = 0; seed < 20; seed++) {
      const dice = new SeededDice(seed)
      const rolled = rollSeed(dice)
      expect(Number.isInteger(rolled)).toBe(true)
      expect(rolled).toBeGreaterThanOrEqual(0)
      expect(rolled).toBeLessThan(4_294_967_296)
      expect(rolled).toBe(rollSeed(new SeededDice(seed)))
      // One roll moved the dice on: the same as one dice.next().
      const once = new SeededDice(seed)
      once.next()
      expect(dice.seed).toBe(once.seed)
    }
  })
})
