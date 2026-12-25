import { describe, expect, it } from 'vitest'
import { eachRecord, isRecord } from '../saveData'

/** A change for the helpers to run: marks the object it was given. */
const mark = (item: Record<string, unknown>) => ({ ...item, marked: true })

describe('isRecord', () => {
  it('is true for plain objects and lists, and false for null, numbers and text', () => {
    expect(isRecord({ version: 1 })).toBe(true)
    expect(isRecord([])).toBe(true)
    expect(isRecord(null)).toBe(false)
    expect(isRecord(3)).toBe(false)
    expect(isRecord('save')).toBe(false)
  })
})

describe('eachRecord', () => {
  it('changes each plain object in a list and leaves the other items alone', () => {
    expect(eachRecord([{ id: 1 }, null, 'x', { id: 2 }], mark)).toEqual([{ id: 1, marked: true }, null, 'x', { id: 2, marked: true }])
  })

  it('passes anything that is not a list through untouched', () => {
    expect(eachRecord(undefined, mark)).toBeUndefined()
    expect(eachRecord({ id: 1 }, mark)).toEqual({ id: 1 })
  })
})
