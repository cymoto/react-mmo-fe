import { describe, expect, it } from 'vitest'
import { haulWords, riskWords } from '../expeditionWords'

describe('haulWords', () => {
  it('says copper as money, in its biggest coins', () => {
    expect(haulWords('copper', 250)).toBe('2 bronze 50 copper')
  })

  it("says any other resource as an amount and the resource's name in lower case", () => {
    expect(haulWords('arrows', 120)).toBe('120 arrows')
    expect(haulWords('crystals', 30)).toBe('30 magic crystals')
  })

  it('rounds a part amount down, since only whole amounts reach the store', () => {
    expect(haulWords('food', 45.6)).toBe('45 food')
  })
})

describe('riskWords', () => {
  it('names the risk with a capital, like "Medium risk"', () => {
    expect(riskWords('medium')).toBe('Medium risk')
    expect(riskWords('High')).toBe('High risk')
  })
})
