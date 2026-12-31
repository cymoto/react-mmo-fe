/**
 * The Fae talents' effects inside the battle's damage rules: a dusted attacker's extra miss roll
 * (strikes and spells), Sparkleshield halving all damage after Barrier (strikes, spells, poison,
 * blasts), and Fae trick turning the first lethal hit into a dodge (strikes, spells, blasts, poison).
 */
import { describe, expect, it } from 'vitest'
import { BARRIER_BLOCK } from '../../../../config/miracles'
import { findUnit } from '../../../../battle/battleState'
import { makeTestBattle } from '../../../../battle/tests/testBattle'
import { makeTestUnit } from '../../../../battle/tests/testUnit'
import { fixedDice } from '../../../../battle/tests/testDice'
import { strike } from '../../../../battle/attacks/strike'
import { blockDamage } from '../../../../battle/statusEffects/barrier'
import { poisonTick } from '../../../../battle/statusEffects/poison'
import { castOnTarget } from '../../../../battle/magic/spellCasting'
import { castAt } from '../../../../battle/magic/aimedSpells'
import { blast } from '../../../../battle/abilities/abilities'
import { withDamageTaken } from '../../../../battle/hitPoints'
import type { BattleUnit } from '../../../../battle/units'

const vairess = makeTestUnit({ id: 'v', name: 'Vairess', tile: { x: 1, y: 1 }, hp: 10, maxHp: 16, defense: 0, agility: 0 })
const brute = makeTestUnit({ id: 'e1', name: 'Brute', side: 'enemy', tile: { x: 2, y: 1 }, attack: 7, agility: 0, mp: 20, maxMp: 20, spellPower: 7, resistance: 0 })
const battleOf = (...units: BattleUnit[]) => makeTestBattle(units)
const her = (battle: ReturnType<typeof battleOf>) => findUnit(battle, 'v')!
// A roll of 0.5 lands in the middle of the damage spread, so a hit does its plain damage (3 + 7 - 0 = 10).
const middle = () => fixedDice(0.5)

describe('Fairydust on an attacker', () => {
  it('a dusted enemy’s strike misses on a low roll, before her dodge, and the log says so', () => {
    const after = strike(battleOf(vairess, { ...brute, dustedTurns: 2 }), 'e1', 'v', fixedDice(0.1))
    expect(her(after).hp).toBe(10)
    expect(after.log.at(-1)).toBe('Brute misses Vairess in the Fairydust.')
    expect(after.scenes.at(-1)!.results[0]).toMatchObject({ unitId: 'v', change: 'dodge' })
  })

  it('on a high roll the dust doesn’t stop the hit', () => {
    const after = strike(battleOf({ ...vairess, hp: 20, maxHp: 20 }, { ...brute, dustedTurns: 2 }), 'e1', 'v', fixedDice(0.6))
    expect(her(after).hp).toBeLessThan(20)
  })

  it('a dusted caster’s damage spell can miss too', () => {
    const caster = { ...brute, dustedTurns: 1 }
    const target = { ...vairess, hp: 20, maxHp: 20 }
    const after = castOnTarget(battleOf(target, caster), caster, 'firebolt', target, fixedDice(0.1))
    expect(her(after).hp).toBe(20)
    expect(after.log.at(-1)).toContain('Fairydust')
  })
})

describe('Sparkleshield', () => {
  const shielded = { ...vairess, hp: 20, maxHp: 20, sparkleTurns: 2 }

  it('halves a strike', () => {
    const after = strike(battleOf(shielded, brute), 'e1', 'v', middle())
    expect(her(after).hp).toBe(20 - 5)
  })

  it('comes after Barrier, and still lets at least 1 through', () => {
    expect(blockDamage({ ...shielded, barrierTurns: 1 }, 10)).toBe(Math.floor((10 - BARRIER_BLOCK) / 2))
    expect(blockDamage({ ...shielded, barrierTurns: 1 }, BARRIER_BLOCK + 1)).toBe(1)
  })

  it('halves a spell and a blast', () => {
    const spelled = castOnTarget(battleOf(shielded, brute), brute, 'firebolt', shielded, middle())
    const plain = castOnTarget(battleOf({ ...shielded, sparkleTurns: 0 }, brute), brute, 'firebolt', { ...shielded, sparkleTurns: 0 }, middle())
    expect(20 - her(spelled).hp).toBe(Math.max(1, Math.floor((20 - her(plain).hp) / 2)))
    const blaster = { ...brute, ability: { kind: 'blast', radius: 1 } } as BattleUnit
    const blasted = blast(battleOf(shielded, blaster), 'e1', middle(), false)
    expect(her(blasted).hp).toBe(20 - 5)
  })

  it('halves poison', () => {
    const poisonedShielded = { ...shielded, maxHp: 40, hp: 40, poisonTurns: 2 }
    const poisonedPlain = { ...poisonedShielded, sparkleTurns: 0 }
    const lost = 40 - her(poisonTick(battleOf(poisonedShielded, brute), 'party')).hp
    const lostPlain = 40 - her(poisonTick(battleOf(poisonedPlain, brute), 'party')).hp
    expect(lost).toBe(Math.max(1, Math.floor(lostPlain / 2)))
  })
})

describe('Fae trick', () => {
  const tricked = { ...vairess, hp: 3, faeTrickTurns: 5 }

  it('turns a lethal strike into a dodge, with the log line and a sparkle on the card, and then it’s over', () => {
    const after = strike(battleOf(tricked, brute), 'e1', 'v', middle())
    expect(her(after).hp).toBe(3)
    expect(her(after).faeTrickTurns).toBeUndefined()
    expect(after.log.at(-1)).toBe('Vairess slips away (Fae trick)!')
    expect(after.scenes.at(-1)!.results[0]).toMatchObject({ unitId: 'v', change: 'dodge', slippedAway: true })
    expect(after.result).toBe('fighting')
  })

  it('lets a hit that wouldn’t kill her land, and stays up', () => {
    const after = strike(battleOf({ ...tricked, hp: 20, maxHp: 20 }, brute), 'e1', 'v', middle())
    expect(her(after).hp).toBe(10)
    expect(her(after).faeTrickTurns).toBe(5)
  })

  it('saves her only once', () => {
    const once = strike(battleOf(tricked, brute), 'e1', 'v', middle())
    const twice = strike(once, 'e1', 'v', middle())
    expect(her(twice).hp).toBe(0)
  })

  it('saves her from a lethal spell, an aimed spell, a blast and poison', () => {
    const spelled = castOnTarget(battleOf(tricked, brute), brute, 'firebolt', tricked, middle())
    expect(her(spelled).hp).toBe(3)
    expect(spelled.log.at(-1)).toContain('slips away')
    const fireballed = castAt(battleOf(tricked, { ...brute, tile: { x: 4, y: 1 } }), 'e1', 'fireball', tricked.tile, middle())
    expect(her(fireballed).hp).toBe(3)
    expect(fireballed.log.join(' ')).toContain('slips away')
    const blaster = { ...brute, ability: { kind: 'blast', radius: 1 } } as BattleUnit
    const blasted = blast(battleOf(tricked, blaster), 'e1', middle(), false)
    expect(her(blasted).hp).toBe(3)
    expect(blasted.log.join(' ')).toContain('slips away')
    const poisonedHer = { ...tricked, hp: 1, poisonTurns: 2 }
    const ticked = poisonTick(battleOf(poisonedHer, brute), 'party')
    expect(her(ticked).hp).toBe(1)
    expect(ticked.log.join(' ')).toContain('slips away')
  })

  it('catches any other lethal damage too, by the plain HP rule', () => {
    expect(withDamageTaken(tricked, 50)).toMatchObject({ hp: 3 })
    expect(withDamageTaken(tricked, 50).faeTrickTurns).toBeUndefined()
  })
})
