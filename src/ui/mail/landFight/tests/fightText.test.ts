import { describe, expect, it } from 'vitest'
import { noTroops } from '../../../../config/troops'
import type { FightResult } from '../../../../map/raids/fights'
import { testFight } from '../../../../map/tests/testFights'
import { fightButtonText, fightResultLine, fightsWaitingLine, fightTitle, isWaitingForAnotherBattle, troopsLostLine } from '../fightText'

const result = (changes: Partial<FightResult> = {}): FightResult => ({
  fight: 'f1',
  kind: 'ambush',
  villageName: 'Ashford',
  result: 'won',
  troopsLost: noTroops(),
  battle: {} as FightResult['battle'],
  ...changes,
})

describe('fightTitle', () => {
  it('names an ambush by its road and a defense by its village', () => {
    expect(fightTitle('ambush', 'Ashford')).toBe('Ambush on the road from Ashford')
    expect(fightTitle('defense', 'Ashford')).toBe('Defend Ashford')
  })
})

describe('fightResultLine', () => {
  it('says how each kind of fight went', () => {
    expect(fightResultLine(result())).toBe('You won! The convoy from Ashford rolls on.')
    expect(fightResultLine(result({ kind: 'defense' }))).toBe('You won! The raiders are driven out of Ashford.')
    expect(fightResultLine(result({ result: 'lost' }))).toBe('You lost. Raiders took the convoy from Ashford.')
    expect(fightResultLine(result({ kind: 'defense', result: 'lost' }))).toBe('You lost. Raiders took everything Ashford had stored.')
  })
})

describe('troopsLostLine', () => {
  it('says no troops were lost, or which were', () => {
    expect(troopsLostLine(noTroops())).toBe('No troops were lost.')
    expect(troopsLostLine({ ...noTroops(), guard: 1 })).toBe('Lost for good: 1 Guard.')
  })
})

describe('fightsWaitingLine', () => {
  it('says nothing with no fights waiting', () => {
    expect(fightsWaitingLine([])).toBeNull()
  })

  it('counts ambushes and attacks', () => {
    expect(fightsWaitingLine([testFight()])).toBe('1 convoy ambushed. Open your Mail to fight.')
    const both = [testFight(), testFight({ id: 'f2', kind: 'defense' }), testFight({ id: 'f3', kind: 'defense' })]
    expect(fightsWaitingLine(both)).toBe('1 convoy ambushed and 2 villages under attack. Open your Mail to fight.')
  })

  it('counts pirate fights too: trade trips stopped at sea and raids on the port', () => {
    const sea = { kind: 'seaFight' } as const
    const raid = { kind: 'portRaid' } as const
    expect(fightsWaitingLine([], [sea, sea, raid])).toBe('2 trade trips stopped by pirates and the port under attack. Open your Mail to fight.')
    expect(fightsWaitingLine([testFight()], [raid])).toBe('1 convoy ambushed and the port under attack. Open your Mail to fight.')
  })
})

describe('fightButtonText', () => {
  it('says Fight, Back to the battle, or that another battle is on', () => {
    const waiting = testFight()
    expect(fightButtonText(waiting, [waiting])).toBe('Fight')
    const started = testFight({ battle: {} as FightResult['battle'] })
    expect(fightButtonText(started, [started])).toBe('Back to the battle')
    expect(fightButtonText(waiting, [waiting, { ...started, id: 'f2' }])).toBe('Another battle is on')
  })
})

describe('isWaitingForAnotherBattle', () => {
  const waiting = testFight()
  const started = testFight({ id: 'f2', battle: {} as FightResult['battle'] })

  it('is false with no battle on', () => {
    expect(isWaitingForAnotherBattle(waiting, [waiting])).toBe(false)
  })

  it('is true for a waiting fight while another fight’s battle is on', () => {
    expect(isWaitingForAnotherBattle(waiting, [waiting, started])).toBe(true)
  })

  it('is false for the fight whose battle is on', () => {
    expect(isWaitingForAnotherBattle(started, [waiting, started])).toBe(false)
  })
})
