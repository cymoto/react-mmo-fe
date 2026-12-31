import { describe, expect, it } from 'vitest'
import { UNIQUE_HEROES } from '../../config/uniqueHeroes'
import { unitFromAdventurer } from '../../battle/party/adventurerUnit'
import { makeTestAdventurer } from '../../heroes/tests/testAdventurer'
import { twinPistolsAttack } from '../uniqueGear'
import { NOELANI_PISTOLS } from './heroKits'

const noelani = UNIQUE_HEROES.noelani

describe('Noelani’s battle unit', () => {
  const hero = makeTestAdventurer({ name: 'Noelani', stats: noelani.stats, uniqueHeroId: 'noelani', uniqueGearLevel: 3 })
  const unit = unitFromAdventurer(hero, 20, {}, { x: 0, y: 0 })

  it('hits with the twin pistols and the gear level’s attack', () => {
    expect(unit.attack).toBe(noelani.stats.strength + twinPistolsAttack(noelani) + noelani.gearLevels[2].attack)
  })

  it('takes less damage for the outfit’s level', () => {
    expect(unit.defense).toBe(noelani.stats.toughness + noelani.gearLevels[2].defense)
  })

  it('shoots as far as the pistols reach, using gunpowder', () => {
    expect(unit.attackRange).toBe(NOELANI_PISTOLS.range)
    expect(unit.ammo).toEqual({ kind: 'gunpowder', perAttack: NOELANI_PISTOLS.gunpowderPerShot })
    expect(unit.weapon).toBeNull()
  })
})
