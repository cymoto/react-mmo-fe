import { describe, expect, it } from 'vitest'
import { convoyTimerTitle, garrisonCardUpkeep, rateTitle, upkeepLabel, UPKEEP_TITLE } from '../villageLabels'

describe('the labels above a village on the map', () => {
  it('says what each per-second number is when hovered', () => {
    expect(rateTitle('copper')).toBe('Copper this village makes per second')
    expect(rateTitle('arrows')).toBe('Arrows this village makes per second')
  })

  it('shows the garrison upkeep a day, and says what it is', () => {
    expect(upkeepLabel(5)).toBe('Upkeep 5 copper/day')
    expect(UPKEEP_TITLE).toMatch(/troops cost a day/)
  })

  it('says what the convoy timer is', () => {
    expect(convoyTimerTitle()).toBe("When this village's next convoy leaves")
  })
})

describe('the garrison building card', () => {
  it('says the upkeep now', () => {
    expect(garrisonCardUpkeep(0)).toBe('Upkeep now: nothing (no troops yet).')
    expect(garrisonCardUpkeep(7)).toBe('Upkeep now: 7 copper a day.')
  })
})
