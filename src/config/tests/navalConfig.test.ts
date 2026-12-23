/** Checks on the naval config (src/config/naval.ts): its numbers fit together. */
import { describe, expect, it } from 'vitest'
import {
  BOARDING_BASE_CHANCE,
  BOARDING_MAX_CHANCE,
  BOARDING_MIN_CHANCE,
  BOARDING_RANGE,
  DEFAULT_CREW,
  DEFAULT_RIFLEMEN,
  MAX_CREW,
  MAX_RIFLEMEN,
  RIFLE_RANGE,
  SEA_COLS,
  SEA_START_COLUMNS,
} from '../naval'

describe('naval config', () => {
  it('keeps boarding chances in order, and boarding no farther than rifle range', () => {
    expect(BOARDING_MIN_CHANCE).toBeLessThanOrEqual(BOARDING_BASE_CHANCE)
    expect(BOARDING_BASE_CHANCE).toBeLessThanOrEqual(BOARDING_MAX_CHANCE)
    expect(BOARDING_RANGE).toBeLessThanOrEqual(RIFLE_RANGE)
  })

  it('leaves open water between the two starting areas', () => {
    expect(SEA_START_COLUMNS * 2).toBeLessThan(SEA_COLS)
  })

  it('starts ships inside the setup limits', () => {
    expect(DEFAULT_RIFLEMEN).toBeLessThanOrEqual(MAX_RIFLEMEN)
    expect(DEFAULT_CREW).toBeLessThanOrEqual(MAX_CREW)
  })
})
