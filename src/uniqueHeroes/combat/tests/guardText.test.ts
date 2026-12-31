import { describe, expect, it } from 'vitest'
import { makeTestUnit } from '../../../battle/tests/testUnit'
import { statusEffectLines } from '../../../battle/descriptions/statusLines'
import { CHAIN_MARK, guardStatusLines } from '../guardText'

describe('the chain mark in both units’ info', () => {
  it('says she is guarding, on her', () => {
    expect(guardStatusLines(makeTestUnit({ guarding: 'bran' }))).toEqual([{ label: `${CHAIN_MARK} Guarding`, value: 'takes every hit meant for the chained ally, until your next turn' }])
  })

  it('says he is guarded, on the ally', () => {
    expect(guardStatusLines(makeTestUnit({ guardedBy: 'pen' }))).toEqual([{ label: `${CHAIN_MARK} Guarded`, value: 'the chained ally takes every hit meant for them, until your next turn' }])
  })

  it('says nothing for anyone else, and shows in the unit info’s status lines', () => {
    expect(guardStatusLines(makeTestUnit())).toEqual([])
    expect(statusEffectLines(makeTestUnit({ guarding: 'bran' })).map((line) => line.label)).toContain(`${CHAIN_MARK} Guarding`)
  })
})
