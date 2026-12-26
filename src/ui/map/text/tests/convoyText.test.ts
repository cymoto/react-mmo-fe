import { describe, expect, it } from 'vitest'
import { newConvoy } from '../../../../map/convoys/convoys'
import { emptyResources } from '../../../../map/resources'
import { gameWithFirstVillage, testVillage } from '../../../../map/tests/testMap'
import { campLabel, convoyLabel, convoyOrigin } from '../convoyText'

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
