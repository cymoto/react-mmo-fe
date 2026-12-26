import { describe, expect, it } from 'vitest'
import { parseWithBigInts, stringifyWithBigInts } from '../bigintJson'

describe('JSON with BigInts', () => {
  it('writes a BigInt as a tagged string, since plain JSON has no BigInts', () => {
    expect(stringifyWithBigInts({ copper: 12n })).toBe('{"copper":{"$bigint":"12"}}')
  })

  it('reads the tagged string back as the same BigInt, however big', () => {
    const data = { copper: 10n ** 36n + 7n, list: [1n, 'a', 2], nested: { n: -5n } }
    expect(parseWithBigInts(stringifyWithBigInts(data))).toEqual(data)
  })

  it('leaves everything else as plain JSON', () => {
    expect(parseWithBigInts('{"copper":250,"name":"$bigint"}')).toEqual({ copper: 250, name: '$bigint' })
  })

  it('leaves an object alone that only looks a bit like a tag', () => {
    expect(parseWithBigInts('{"x":{"$bigint":"12","more":1}}')).toEqual({ x: { $bigint: '12', more: 1 } })
    expect(parseWithBigInts('{"x":{"$bigint":"twelve"}}')).toEqual({ x: { $bigint: 'twelve' } })
  })
})
