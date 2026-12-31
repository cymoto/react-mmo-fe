/**
 * Every kind of damage meant for the ally Penelope guards lands on her instead (n): melee and shots
 * (strike), spells, area hits (she takes her own share plus the ally's), blasts, drains, flame, splash
 * and poison. Each is worked out against HER (defense, dodge), and side effects land on her.
 */
import { describe, expect, it } from 'vitest'
import { findUnit, type Battle } from '../../../battle/battleState'
import { makeTestBattle } from '../../../battle/tests/testBattle'
import { makeTestUnit } from '../../../battle/tests/testUnit'
import { fixedDice } from '../../../battle/tests/testDice'
import { strike } from '../../../battle/attacks/strike'
import { carryOutPlan } from '../../../battle/turns/enemyAction'
import { castOnTarget } from '../../../battle/magic/spellCasting'
import { castAt } from '../../../battle/magic/aimedSpells'
import { blast, drainLife } from '../../../battle/abilities/abilities'
import { breatheFire } from '../../../battle/abilities/flameBreath'
import { warMachineVolley } from '../../../battle/abilities/warMachine'
import type { BattleUnit } from '../../../battle/units'
import { withGuardLink } from '../guardLinks'

// Rolls of 0.5: no dodge (nobody is quicker), and every hit for exactly its base damage.
const even = () => fixedDice(0.5)
const penelope = makeTestUnit({ id: 'pen', name: 'Penelope', uniqueHeroId: 'penelope', tile: { x: 2, y: 2 }, hp: 40, maxHp: 40, defense: 6, resistance: 3 })
const bran = makeTestUnit({ id: 'bran', name: 'Bran', tile: { x: 3, y: 2 }, hp: 20, maxHp: 20, defense: 1, resistance: 1 })
const ogre = makeTestUnit({ id: 'e', name: 'Ogre', side: 'enemy', tile: { x: 4, y: 2 }, attack: 10, hp: 50, maxHp: 50 })

/** A battle where Penelope already guards Bran. */
const guarded = (others: BattleUnit[] = [ogre], pen = penelope, ally = bran): Battle => {
  const battle = makeTestBattle([pen, ally, ...others])
  return { ...battle, units: withGuardLink(battle.units, pen, ally) }
}
const hp = (battle: Battle, id: string) => findUnit(battle, id)!.hp

describe('a strike (melee, an arrow, a shot)', () => {
  it('lands on her, against her defense, and the log says she took it', () => {
    const hit = strike(guarded(), 'e', 'bran', even())
    // 3 + 10 attack - her 6 defense = 7 (Bran's 1 defense would have let 12 through).
    expect(hp(hit, 'pen')).toBe(33)
    expect(hp(hit, 'bran')).toBe(20)
    expect(hit.log).toEqual(['Penelope takes the hit for Bran.', 'Ogre hits Penelope for 7.'])
  })

  it('heals nobody: her club heals her only on her own smash (see clubHeal.ts)', () => {
    const hit = strike(guarded([ogre], { ...penelope, hp: 30 }), 'e', 'bran', even())
    expect(hp(hit, 'pen')).toBe(23)
    expect(hit.log.some((line) => line.includes('heals'))).toBe(false)
  })

  it('her dodge counts, not his', () => {
    const quick = { ...penelope, agility: 10 }
    const hit = strike(guarded([ogre], quick), 'e', 'bran', fixedDice(0.1))
    expect(hp(hit, 'pen')).toBe(40)
    expect(hp(hit, 'bran')).toBe(20)
    expect(hit.log.at(-1)).toBe('Penelope dodges Ogre.')
  })

  it('the fight card is told she jumped in for him', () => {
    const hit = strike(guarded(), 'e', 'bran', even())
    expect(hit.scenes.at(-1)!.results[0]).toMatchObject({ unitId: 'pen', change: 'hit', amount: 7, guardedFor: 'bran' })
  })

  it('a hit that kills her passes nothing on, and ends the guard', () => {
    const hit = strike(guarded([ogre], { ...penelope, hp: 3 }), 'e', 'bran', even())
    expect(hp(hit, 'pen')).toBe(0)
    expect(hp(hit, 'bran')).toBe(20)
    expect(findUnit(hit, 'bran')!.guardedBy).toBeUndefined()
    // The next hit on him is his own.
    expect(hp(strike(hit, 'e', 'bran', even()), 'bran')).toBe(8)
  })

  it('a bite’s poison lands on her, not him', () => {
    const spider = { ...ogre, ability: { kind: 'poison' as const } }
    const bitten = strike(guarded([spider]), 'e', 'bran', even())
    expect(findUnit(bitten, 'pen')!.poisonTurns).toBeGreaterThan(0)
    expect(findUnit(bitten, 'bran')!.poisonTurns).toBeUndefined()
  })
})

describe('an enemy’s turn', () => {
  it('a guarded ally with a lance and shield gets no parry game: the hit goes to her, who can’t parry', () => {
    const lancer = { ...bran, canParry: true }
    const after = carryOutPlan(guarded([ogre], penelope, lancer), ogre, { mode: 'attacking', moveTo: ogre.tile, targetId: 'bran' }, even(), { slow: false, shielded: false }, [])
    expect(after.parry).toBeNull()
    expect(hp(after, 'pen')).toBe(33)
    expect(hp(after, 'bran')).toBe(20)
  })
})

describe('spells', () => {
  it('a spell cast at him hits her, against her resistance', () => {
    const mage = makeTestUnit({ id: 'm', name: 'Mage', side: 'enemy', tile: { x: 5, y: 2 }, spellPower: 8, mp: 20, maxMp: 20, spells: ['firebolt'] })
    const cast = castOnTarget(guarded([mage]), mage, 'firebolt', bran, even())
    expect(hp(cast, 'bran')).toBe(20)
    // 3 + 8 power - her 3 resistance = 8.
    expect(hp(cast, 'pen')).toBe(32)
    expect(cast.log).toContain('Penelope takes the hit for Bran.')
  })

  it('a heal on him is still his', () => {
    const priest = makeTestUnit({ id: 'p', name: 'Priest', tile: { x: 3, y: 3 }, miraclePower: 5, divinity: 20, maxDivinity: 20, spells: ['heal'] })
    const cast = castOnTarget(guarded([ogre, priest], penelope, { ...bran, hp: 10 }), priest, 'heal', { ...bran, hp: 10 }, even())
    expect(hp(cast, 'bran')).toBeGreaterThan(10)
  })

  it('a Lightning Bolt that reaches him strikes her instead', () => {
    const caster = makeTestUnit({ id: 'c', name: 'Caster', tile: { x: 3, y: 5 }, spellPower: 6, mp: 30, maxMp: 30, spells: ['lightning-bolt'] })
    const cast = castAt(guarded([ogre, caster]), 'c', 'lightning-bolt', { x: 3, y: 4 }, even())
    expect(hp(cast, 'bran')).toBe(20)
    expect(hp(cast, 'pen')).toBeLessThan(40)
    expect(cast.log.at(-1)).toContain('Penelope for')
    expect(cast.log.at(-1)).toContain('taking the hit for Bran')
  })
})

describe('area hits catching both of them', () => {
  it('a blast: she takes her own share and his', () => {
    const keg = makeTestUnit({ id: 'k', name: 'Keg', side: 'enemy', tile: { x: 2, y: 3 }, attack: 10, ability: { kind: 'blast', radius: 2 } })
    const alone = blast(makeTestBattle([penelope, bran, keg]), 'k', even(), false)
    const both = blast(guarded([keg]), 'k', even(), false)
    const ownShare = 40 - hp(alone, 'pen')
    expect(hp(both, 'bran')).toBe(20)
    expect(40 - hp(both, 'pen')).toBe(ownShare * 2)
  })

  it('a life drain: she loses his share too', () => {
    const wraith = makeTestUnit({ id: 'w', name: 'Wraith', side: 'enemy', tile: { x: 2, y: 3 }, hp: 5, maxHp: 30, ability: { kind: 'lifeDrain', range: 3, amount: 4 } })
    const drained = drainLife(guarded([wraith]), 'w')
    expect(hp(drained, 'bran')).toBe(20)
    expect(hp(drained, 'pen')).toBe(32)
    expect(hp(drained, 'w')).toBe(13)
  })
})

describe('fire', () => {
  it('a dragon’s flame breath over both: she burns twice, he not at all', () => {
    const dragon = makeTestUnit({ id: 'd', name: 'Dragon', side: 'enemy', tile: { x: 2, y: 0 }, spellPower: 8, ability: { kind: 'flameBreath', size: 3 } })
    const alone = breatheFire(makeTestBattle([penelope, bran, dragon]), 'd', 'down', even(), false)
    const both = breatheFire(guarded([dragon]), 'd', 'down', even(), false)
    expect(hp(alone, 'bran')).toBeLessThan(20)
    expect(hp(both, 'bran')).toBe(20)
    expect(40 - hp(both, 'pen')).toBe((40 - hp(alone, 'pen')) * 2)
  })

  it('Dr Warmachine’s flamethrower on him burns her', () => {
    const machine = makeTestUnit({ id: 'w', name: 'Dr Warmachine', side: 'enemy', tile: { x: 4, y: 2 }, spellPower: 6, ability: { kind: 'warMachine', shots: 1 } })
    const burned = warMachineVolley(guarded([machine]), 'w', 'bran', even(), false)
    expect(hp(burned, 'bran')).toBe(20)
    expect(hp(burned, 'pen')).toBeLessThan(40)
    expect(burned.log).toContain('Penelope takes the hit for Bran.')
  })
})
