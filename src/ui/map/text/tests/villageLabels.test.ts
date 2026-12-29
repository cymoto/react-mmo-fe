import { describe, expect, it } from 'vitest'
import { convoyTimerTitle, garrisonCardUpkeep, rateTitle, upkeepLabel, UPKEEP_TITLE } from '../villageLabels'
import { rateText } from '../rateText'
import { newConvoy } from '../../../../map/convoys/convoys'
import { emptyResources } from '../../../../map/resources'
import { gameWithFirstVillage, testVillage } from '../../../../map/tests/testMap'
import { campLabel, convoyLabel, convoyOrigin } from '../convoyText'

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

describe('rateText', () => {
  it('shows 0 when nothing is made', () => {
    expect(rateText(0)).toBe('0')
  })

  it('shows whole numbers and up to two decimal places', () => {
    expect(rateText(3)).toBe('3')
    expect(rateText(0.1)).toBe('0.1')
    expect(rateText(0.05)).toBe('0.05')
    expect(rateText(1 / 3)).toBe('0.33')
  })
})

describe('convoy and camp words on the map', () => {
  it('labels a convoy cart, saying when it’s ambushed', () => {
    expect(convoyLabel('Ashford', false)).toBe('A convoy from Ashford')
    expect(convoyLabel('Ashford', true)).toBe('A convoy from Ashford, ambushed')
  })

  it('labels a bandit camp by the road it sits on', () => {
    expect(campLabel('Ashford')).toBe('Bandit camp on the road to Ashford')
  })

  it('names the village a convoy left from, or "a village" when it’s gone', () => {
    const village = testVillage()
    const { map } = gameWithFirstVillage(village)
    const convoy = newConvoy('c1', village, emptyResources(), 0)
    expect(convoyOrigin(map, convoy)).toBe('Ashford')
    expect(convoyOrigin(map, { ...convoy, village: 'gone' })).toBe('a village')
  })
})
