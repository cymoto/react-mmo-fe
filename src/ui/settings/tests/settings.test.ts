import { describe, expect, it } from 'vitest'
import { readSettings } from '../settings'

describe('readSettings', () => {
  it('uses the defaults when nothing was saved', () => {
    expect(readSettings(null)).toEqual({ fightSpeed: 'normal' })
  })

  it('reads a saved fight speed', () => {
    expect(readSettings('{"fightSpeed":"fast"}')).toEqual({ fightSpeed: 'fast' })
  })

  it('falls back to the default for an unknown speed or broken text', () => {
    expect(readSettings('{"fightSpeed":"ludicrous"}')).toEqual({ fightSpeed: 'normal' })
    expect(readSettings('not json')).toEqual({ fightSpeed: 'normal' })
    expect(readSettings('null')).toEqual({ fightSpeed: 'normal' })
  })
})
