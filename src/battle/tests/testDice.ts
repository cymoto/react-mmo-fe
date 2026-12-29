/**
 * Dice that always roll the same number, for tests that need a roll to go one way
 * (like a dodge that must happen). Only test files use this.
 */
import { SeededDice } from '../../core/random'

/** Dice whose every roll (`next()`) gives `value`, from 0 up to just under 1. 0 means "the lowest roll". */
export const fixedDice = (value: number): SeededDice => {
  const dice = new SeededDice(0)
  dice.next = () => value
  return dice
}
