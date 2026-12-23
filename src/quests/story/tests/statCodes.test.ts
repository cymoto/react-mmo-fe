import { describe, expect, it } from 'vitest'
import { bestNameFor, codeInBestName, STAT_CODES, statForCode } from '../statCodes'

describe('statForCode', () => {
  it('gives the stat a three-letter code stands for, with DEF meaning Toughness', () => {
    expect(statForCode('FAI')).toBe('faith')
    expect(statForCode('DEF')).toBe('toughness')
  })

  it('gives undefined for an unknown code or anything that is not a string', () => {
    expect(statForCode('XYZ')).toBeUndefined()
    expect(statForCode('fai')).toBeUndefined()
    expect(statForCode(3)).toBeUndefined()
    expect(statForCode(undefined)).toBeUndefined()
  })

  it('has a code for each of the six stats', () => {
    expect(new Set(Object.values(STAT_CODES)).size).toBe(6)
  })
})

describe('best_ names', () => {
  it('makes the "best at a stat" name for a code, like best_STR', () => {
    expect(bestNameFor('STR')).toBe('best_STR')
  })

  it('reads the code back out of a best_ name', () => {
    expect(codeInBestName('best_FAI')).toBe('FAI')
    // Only the prefix is read: whether the code is a real stat is statForCode's job.
    expect(codeInBestName('best_XYZ')).toBe('XYZ')
  })

  it('gives undefined for a name that is not a best_ name', () => {
    expect(codeInBestName('party')).toBeUndefined()
    expect(codeInBestName('the best_STR')).toBeUndefined()
  })
})
