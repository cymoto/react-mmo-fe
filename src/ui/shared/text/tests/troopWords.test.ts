import { describe, expect, it } from 'vitest'
import { noTroops } from '../../../../config/troops'
import { troopCountsText, troopName, troopStatsText } from '../troopWords'

describe('troopName', () => {
  it('names one troop, or several', () => {
    expect(troopName('guard', 1)).toBe('Guard')
    expect(troopName('guard', 2)).toBe('Guards')
    expect(troopName('rifleman', 3)).toBe('Riflemen')
    expect(troopName('mortarman', 0)).toBe('Mortarmen')
    expect(troopName('priest', 2)).toBe('Priests')
    expect(troopName('pirate', 1)).toBe('Pirate mercenary')
    expect(troopName('pirate', 2)).toBe('Pirate mercenaries')
  })
})

describe('troopCountsText', () => {
  it('lists the kinds there are, in the usual order', () => {
    expect(troopCountsText({ ...noTroops(), priest: 1, guard: 2 })).toBe('2 Guards, 1 Priest')
  })

  it('says when there are none', () => {
    expect(troopCountsText(noTroops())).toBe('No troops')
  })
})

describe('troopStatsText', () => {
  it('gives a troop’s battle numbers at a garrison level', () => {
    expect(troopStatsText('guard', 1)).toMatch(/^HP \d+ · Attack \d+ · Defense \d+ · Move \d+ · Range \d+$/)
  })

  it('a higher garrison level makes the troop stronger', () => {
    const hp = (text: string) => Number(/HP (\d+)/.exec(text)![1])
    expect(hp(troopStatsText('guard', 3))).toBeGreaterThan(hp(troopStatsText('guard', 1)))
  })

  it('shows a mortar’s range from its closest shot', () => {
    expect(troopStatsText('mortarman', 1)).toMatch(/Range \d+-\d+$/)
  })

  it('shows a priest’s Divinity', () => {
    expect(troopStatsText('priest', 1)).toMatch(/Divinity \d+/)
  })
})
