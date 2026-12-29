import { describe, expect, it } from 'vitest'
import { noTroops } from '../../../../config/troops'
import { newConvoy } from '../../../../map/convoys/convoys'
import { emptyResources } from '../../../../map/resources'
import { gameWithFirstVillage, testVillage } from '../../../../map/tests/testMap'
import { escortStepLabel, troopCapText, troopsOut, troopWhereText, upgradeButtonText, upgradeNote, upkeepText, villageUpkeep } from '../garrisonText'
import { defenseText, garrisonRaidText, unguardedRaidText } from '../raidText'

const garrisoned = (changes = {}) => testVillage({ garrison: 1 }, { garrisonLevel: 1, ...changes })

describe('the garrison panel’s words', () => {
  it('counts the troops owned against the cap', () => {
    const village = garrisoned({ troops: { ...noTroops(), guard: 3 } })
    expect(troopCapText(gameWithFirstVillage(village), village)).toBe('Troops: 3 of 8')
  })

  it('the upgrade button names the next level and its price, or says it’s the top level', () => {
    expect(upgradeButtonText(garrisoned())).toBe('Upgrade to level 2 (10 silver)')
    expect(upgradeButtonText(garrisoned({ garrisonLevel: 10 }))).toBe('Top level')
  })

  it('counts a kind’s troops out with convoys', () => {
    const village = garrisoned({ troops: { ...noTroops(), guard: 1 } })
    const game = gameWithFirstVillage(village)
    const convoy = newConvoy('c1', village, emptyResources(), 0, { ...noTroops(), guard: 2 })
    const withConvoy = { ...game, map: { ...game.map, convoys: [convoy] } }
    expect(troopsOut(withConvoy, 'v1', 'guard')).toBe(2)
    expect(troopsOut(withConvoy, 'v1', 'priest')).toBe(0)
  })

  it('says where a kind’s troops are', () => {
    expect(troopWhereText(2, 0)).toBe('2 at home')
    expect(troopWhereText(1, 3)).toBe('1 at home, 3 out with convoys or in a fight')
  })

  it('says the upkeep a day here and for the whole kingdom', () => {
    expect(upkeepText(0, 0)).toBe('Upkeep: none yet (each troop costs 5 copper a day)')
    expect(upkeepText(5, 12)).toBe('Upkeep: 5 copper a day here, 12 copper for the whole kingdom')
  })

  it('counts the upkeep of one village’s troops, out with convoys too', () => {
    const village = garrisoned({ troops: { ...noTroops(), guard: 1 } })
    const game = gameWithFirstVillage(village)
    const convoy = newConvoy('c1', village, emptyResources(), 0, { ...noTroops(), priest: 2 })
    expect(villageUpkeep({ ...game, map: { ...game.map, convoys: [convoy] } }, 'v1')).toBe(3 * 5)
  })

  it('writes the reason beside the Upgrade button, except at the top level (the button says so)', () => {
    expect(upgradeNote('Not enough copper')).toBe('Not enough copper')
    expect(upgradeNote('The garrison is at its top level')).toBeNull()
    expect(upgradeNote(null)).toBeNull()
  })

  it('labels the escort’s − and + buttons for screen readers', () => {
    expect(escortStepLabel('guard', 'fewer')).toBe('One fewer Guard per convoy')
    expect(escortStepLabel('rifleman', 'more')).toBe('One more Rifleman per convoy')
  })
})

const unguarded = testVillage()

describe('the raid lines on a village’s panels', () => {
  it('gives an unguarded village’s raid chances and what a raid takes', () => {
    expect(unguardedRaidText(unguarded)).toBe(
      'Raid chance: 10% each time its convoy leaves, 10% for each convoy. With no troops, a raid takes everything stored here and a robbed convoy loses its load. A garrison can hire troops to stop them.',
    )
  })

  it('gives a garrisoned village’s (lower) raid chances', () => {
    expect(garrisonRaidText(garrisoned())).toBe('Raid chance: 8% on the village each time its convoy leaves, 8% for each convoy.')
  })

  it('says how often the troops at home beat off a raid', () => {
    expect(defenseText(garrisoned())).toBe('The troops at home beat off a raid by themselves 0% of the time. Otherwise you fight it from your Mail.')
  })
})
