import { describe, expect, it } from 'vitest'
import { SeededDice } from '../../../core/random'
import { findUnit, moveTargets } from '../../battleState'
import { attackUnit, canAttack, cancelMove, castSpell, castSpellAt, moveUnit, waitUnit } from '../playerTurn'
import { HIT_RADIUS } from '../../../config/aimingGame'
import { FAST_LETTERS_PER_SECOND, SLOW_LETTERS_PER_SECOND } from '../../../config/castingGame'
import { incantationFor, incantationLetters } from '../../minigames/incantation'
import { makeTestBattle } from '../../tests/testBattle'
import { makeTestUnit } from '../../tests/testUnit'

// 10 Wisdom (resistance): Mira's hits aren't rolled up or down, so the damage below is exact.
const mira = makeTestUnit({ id: 'a1', name: 'Mira', tile: { x: 0, y: 0 }, attack: 4, resistance: 10 })
const bram = makeTestUnit({ id: 'a2', name: 'Bram', tile: { x: 0, y: 2 } })
const skeleton = makeTestUnit({ id: 'e1', side: 'enemy', name: 'Skeleton', kind: 'skeleton', tile: { x: 7, y: 5 }, hp: 12, maxHp: 12 })
const dice = () => new SeededDice(5)

/** What the screen would send for a fast cast with a perfect stop, or a slow one just inside the zone. */
const perfectCast = (battle: Parameters<typeof incantationFor>[0], spell: Parameters<typeof incantationFor>[2]) => {
  return { typingSeconds: incantationLetters(incantationFor(battle, 'a1', spell)) / FAST_LETTERS_PER_SECOND, timerMiss: 0, mistyped: false }
}
const sloppyCast = (battle: Parameters<typeof incantationFor>[0], spell: Parameters<typeof incantationFor>[2]) => {
  return { typingSeconds: incantationLetters(incantationFor(battle, 'a1', spell)) / SLOW_LETTERS_PER_SECOND, timerMiss: 0.0999, mistyped: false }
}
const mistyped = { typingSeconds: 3, timerMiss: 0, mistyped: true }

describe('moveTargets', () => {
  it('reaches tiles in range, walks through allies but never ends on anyone', () => {
    const battle = makeTestBattle([mira, { ...bram, tile: { x: 1, y: 0 } }, { ...skeleton, tile: { x: 0, y: 1 } }])
    const targets = moveTargets(battle, findUnit(battle, 'a1')!)
    // Through Bram at 1,0 to 2,0 and 3,0.
    expect(targets.has('3,0')).toBe(true)
    expect(targets.has('1,0')).toBe(false)
    // The skeleton at 0,1 blocks the way down.
    expect(targets.has('0,1')).toBe(false)
    expect(targets.get('0,0')).toEqual([{ x: 0, y: 0 }])
  })
})

describe('moveUnit', () => {
  const battle = makeTestBattle([mira, bram, skeleton])

  it('walks an adventurer to a tile in range and remembers where they came from', () => {
    const moved = moveUnit(battle, 'a1', { x: 2, y: 1 })
    expect(findUnit(moved, 'a1')).toMatchObject({ tile: { x: 2, y: 1 }, moved: true, acted: false, movedFrom: { x: 0, y: 0 } })
    // The battle passed in isn't changed.
    expect(findUnit(battle, 'a1')!.tile).toEqual({ x: 0, y: 0 })
  })

  it('does nothing for a tile out of range, a second move, an enemy, or a battle that is over', () => {
    expect(moveUnit(battle, 'a1', { x: 4, y: 0 })).toBe(battle)
    const once = moveUnit(battle, 'a1', { x: 1, y: 0 })
    expect(moveUnit(once, 'a1', { x: 2, y: 0 })).toBe(once)
    expect(moveUnit(battle, 'e1', { x: 6, y: 5 })).toBe(battle)
    const over = { ...battle, result: 'won' as const }
    expect(moveUnit(over, 'a1', { x: 1, y: 0 })).toBe(over)
  })

  it('can take the move back before acting', () => {
    const back = cancelMove(moveUnit(battle, 'a1', { x: 2, y: 1 }), 'a1')
    expect(findUnit(back, 'a1')).toMatchObject({ tile: { x: 0, y: 0 }, moved: false, movedFrom: null })
  })
})

describe('attackUnit', () => {
  const nextTo = { ...skeleton, tile: { x: 1, y: 0 } }

  it('hits an enemy next to the adventurer and greys the adventurer out', () => {
    const battle = makeTestBattle([mira, bram, nextTo])
    const after = attackUnit(battle, 'a1', 'e1', dice())
    // 3 + 4 attack - 1 defense = 6. A skeleton with agility 0 never dodges.
    expect(findUnit(after, 'e1')!.hp).toBe(6)
    expect(findUnit(after, 'a1')).toMatchObject({ acted: true, moved: true })
    expect(after.log.at(-1)).toBe('Mira hits Skeleton for 6.')
  })

  it('does nothing when the enemy is out of reach or already acted', () => {
    const battle = makeTestBattle([mira, bram, skeleton])
    expect(attackUnit(battle, 'a1', 'e1', dice())).toBe(battle)
    const acted = makeTestBattle([{ ...mira, acted: true }, bram, nextTo])
    expect(attackUnit(acted, 'a1', 'e1', dice())).toBe(acted)
  })

  it('wins the battle when the last enemy falls', () => {
    const battle = makeTestBattle([mira, bram, { ...nextTo, hp: 2 }])
    const after = attackUnit(battle, 'a1', 'e1', dice())
    expect(findUnit(after, 'e1')!.hp).toBe(0)
    expect(after.result).toBe('won')
    expect(after.log).toContain('Skeleton falls.')
  })
})

describe('attackUnit with a pistol and a sword (the default captain on deck)', () => {
  const officer = { ...mira, kind: 'navy_captain', ability: { kind: 'pistolAndSword' as const, pistolRange: 2, pistolAttack: 5 } }

  it('swings only the sword (one scene), and he can still shoot this turn', () => {
    const battle = makeTestBattle([officer, bram, { ...skeleton, tile: { x: 1, y: 0 }, hp: 40, maxHp: 40 }])
    const after = attackUnit(battle, 'a1', 'e1', dice())
    expect(after.scenes).toHaveLength(1)
    expect(findUnit(after, 'a1')).toMatchObject({ acted: false })
  })

  it('can’t reach an enemy 2 tiles away with Attack (that’s the pistol’s Shoot)', () => {
    const battle = makeTestBattle([officer, bram, { ...skeleton, tile: { x: 2, y: 0 } }])
    expect(canAttack(officer, findUnit(battle, 'e1')!, battle.map)).toBe(false)
    expect(attackUnit(battle, 'a1', 'e1', dice())).toBe(battle)
  })
})

describe('attackUnit with the aiming game (ranged attacks)', () => {
  // Mira with a bow: reach 2, 1 arrow a shot. The skeleton 2 steps away; it never dodges (agility 0).
  const archer = { ...mira, attackRange: 2, ammo: { kind: 'arrows' as const, perAttack: 1 } }
  const target = { ...skeleton, tile: { x: 2, y: 0 } }
  const battle = makeTestBattle([archer, bram, target], { supplies: { gunpowder: 0, arrows: 3, reverence: 0, crystals: 0, food: 0, medicine: 0 } })

  it('hits as before with the crosshair over the target, or with no aim sent', () => {
    expect(findUnit(attackUnit(battle, 'a1', 'e1', dice(), { offCentre: HIT_RADIUS }), 'e1')!.hp).toBe(12 - 6)
    expect(findUnit(attackUnit(battle, 'a1', 'e1', dice()), 'e1')!.hp).toBe(12 - 6)
  })

  it('a bullseye hits a little harder (6 x 1.2 = 7)', () => {
    expect(findUnit(attackUnit(battle, 'a1', 'e1', dice(), { offCentre: 0 }), 'e1')!.hp).toBe(12 - 7)
  })

  it('a miss does no damage and shows no fight scene, but uses the arrow and the adventurer’s turn', () => {
    const after = attackUnit(battle, 'a1', 'e1', dice(), { offCentre: 1 })
    expect(findUnit(after, 'e1')!.hp).toBe(12)
    expect(findUnit(after, 'a1')).toMatchObject({ acted: true, moved: true })
    expect(after.supplies.arrows).toBe(2)
    expect(after.log).toEqual(['Mira’s shot misses Skeleton.'])
    expect(after.scenes).toEqual([])
  })

  it('can only miss a shot that could have been taken', () => {
    const tooFar = makeTestBattle([archer, bram, skeleton], { supplies: { gunpowder: 0, arrows: 3, reverence: 0, crystals: 0, food: 0, medicine: 0 } })
    expect(attackUnit(tooFar, 'a1', 'e1', dice(), { offCentre: 1 })).toBe(tooFar)
    const noArrows = makeTestBattle([archer, bram, target], { supplies: { gunpowder: 0, arrows: 0, reverence: 0, crystals: 0, food: 0, medicine: 0 } })
    expect(attackUnit(noArrows, 'a1', 'e1', dice(), { offCentre: 1 })).toBe(noArrows)
  })

  it('leaves melee attacks alone: a sword swing hits whatever the aim says', () => {
    const nextTo = makeTestBattle([mira, bram, { ...skeleton, tile: { x: 1, y: 0 } }])
    expect(findUnit(attackUnit(nextTo, 'a1', 'e1', dice(), { offCentre: 5 }), 'e1')!.hp).toBe(12 - 6)
  })
})

describe('attackUnit with the strike game (melee attacks)', () => {
  // Mira with a sword next to the skeleton: a plain hit is 6 (see attackUnit above).
  const battle = makeTestBattle([mira, bram, { ...skeleton, tile: { x: 1, y: 0 } }])
  const hpAfter = (strike?: unknown) => findUnit(attackUnit(battle, 'a1', 'e1', dice(), undefined, strike), 'e1')!.hp

  it('hits as before with no strike sent', () => {
    expect(hpAfter()).toBe(12 - 6)
  })

  it('hits hardest in the green (6 x 1.25 = 8), middling in the yellow (6 x 0.8 = 5), weakly in the red (6 x 0.3 = 2)', () => {
    expect(hpAfter({ position: 0 })).toBe(12 - 8)
    expect(hpAfter({ position: 0.4 })).toBe(12 - 5)
    expect(hpAfter({ position: -1 })).toBe(12 - 2)
  })

  it('leaves ranged attacks alone: a shot hits whatever the strike says', () => {
    const archer = { ...mira, attackRange: 2, ammo: { kind: 'arrows' as const, perAttack: 1 } }
    const shooting = makeTestBattle([archer, bram, { ...skeleton, tile: { x: 2, y: 0 } }], { supplies: { gunpowder: 0, arrows: 3, reverence: 0, crystals: 0, food: 0, medicine: 0 } })
    expect(findUnit(attackUnit(shooting, 'a1', 'e1', dice(), undefined, { position: 1 }), 'e1')!.hp).toBe(12 - 6)
  })
})

describe('castSpell', () => {
  it('casts a spell on a target in range', () => {
    const mage = { ...mira, spells: ['firebolt' as const], mp: 6, maxMp: 6, spellPower: 3 }
    const battle = makeTestBattle([mage, bram, { ...skeleton, tile: { x: 3, y: 0 } }])
    const after = castSpell(battle, 'a1', 'firebolt', 'e1', dice())
    // 3 + 3 spell power - 1 resistance = 5.
    expect(findUnit(after, 'e1')!.hp).toBe(12 - 5)
    expect(findUnit(after, 'a1')).toMatchObject({ mp: 3, acted: true })
  })

  it('does nothing for a spell the adventurer can’t cast', () => {
    const battle = makeTestBattle([mira, bram, { ...skeleton, tile: { x: 3, y: 0 } }])
    expect(castSpell(battle, 'a1', 'firebolt', 'e1', dice())).toBe(battle)
  })
})

describe('castSpell with the casting game', () => {
  const mage = { ...mira, spells: ['firebolt' as const, 'heal' as const], mp: 6, maxMp: 6, spellPower: 3, divinity: 6, maxDivinity: 6 }
  const battle = makeTestBattle([mage, bram, { ...skeleton, tile: { x: 3, y: 0 } }], { supplies: { gunpowder: 0, arrows: 0, reverence: 10, crystals: 10, food: 0, medicine: 0 } })

  it('a fast, perfect cast hits harder (5 x 1.25 = 6), a slow, sloppy one softer (5 x 0.75 = 4)', () => {
    expect(findUnit(castSpell(battle, 'a1', 'firebolt', 'e1', dice(), perfectCast(battle, 'firebolt')), 'e1')!.hp).toBe(12 - 6)
    expect(findUnit(castSpell(battle, 'a1', 'firebolt', 'e1', dice(), sloppyCast(battle, 'firebolt')), 'e1')!.hp).toBe(12 - 4)
  })

  it('a fizzle does nothing to the target, uses no MP or crystals, but uses up the adventurer’s turn', () => {
    const after = castSpell(battle, 'a1', 'firebolt', 'e1', dice(), mistyped)
    expect(findUnit(after, 'e1')!.hp).toBe(12)
    expect(findUnit(after, 'a1')).toMatchObject({ mp: 6, acted: true })
    expect(after.supplies.crystals).toBe(10)
    expect(after.log).toEqual(['Mira’s Firebolt fizzles. No MP or crystals are used.'])
    expect(after.scenes).toEqual([])
  })

  it('can only fizzle a cast that could have gone off', () => {
    const farAway = makeTestBattle([mage, bram, skeleton])
    expect(castSpell(farAway, 'a1', 'firebolt', 'e1', dice(), mistyped)).toBe(farAway)
  })

  it('leaves miracles alone: a heal works the same whatever the attempt says', () => {
    const hurt = makeTestBattle([mage, { ...bram, hp: 2, maxHp: 20, tile: { x: 1, y: 0 } }, skeleton])
    const plain = castSpell(hurt, 'a1', 'heal', 'a2', dice())
    const withAttempt = castSpell(hurt, 'a1', 'heal', 'a2', dice(), mistyped)
    expect(withAttempt).toEqual(plain)
  })
})

describe('turns', () => {
  it('waiting greys the adventurer out', () => {
    const battle = makeTestBattle([mira, bram, skeleton])
    expect(findUnit(waitUnit(battle, 'a1', dice()), 'a1')!.acted).toBe(true)
  })

  it('ends the turn by itself once every adventurer has acted', () => {
    const battle = makeTestBattle([mira, bram, skeleton])
    const after = waitUnit(waitUnit(battle, 'a1', dice()), 'a2', dice())
    expect(after.turn).toBe(2)
    expect(after.enemyPhasesDone).toBe(1)
    expect(findUnit(after, 'a1')).toMatchObject({ acted: false, moved: false })
    // The skeleton walked toward the party.
    expect(findUnit(after, 'e1')!.tile).not.toEqual({ x: 7, y: 5 })
  })
})

describe('a unit that can’t move and shoot (the enemy rifleman’s rule)', () => {
  const gunner = makeTestUnit({ id: 'a1', name: 'Gil', tile: { x: 0, y: 0 }, attackRange: 4, cantMoveAndShoot: true })
  const target = makeTestUnit({ id: 'e1', side: 'enemy', name: 'Skeleton', tile: { x: 4, y: 0 }, hp: 30, maxHp: 30 })

  it('shoots when it hasn’t walked this turn', () => {
    const after = attackUnit(makeTestBattle([gunner, target]), 'a1', 'e1', new SeededDice(1))
    expect(findUnit(after, 'e1')!.hp).toBeLessThan(30)
  })

  it('can’t shoot after walking, but can after taking the walk back', () => {
    const walked = moveUnit(makeTestBattle([gunner, target]), 'a1', { x: 1, y: 0 })
    expect(canAttack(findUnit(walked, 'a1')!, target, walked.map)).toBe(false)
    expect(attackUnit(walked, 'a1', 'e1', new SeededDice(1))).toBe(walked)
    const back = cancelMove(walked, 'a1')
    expect(canAttack(findUnit(back, 'a1')!, target, back.map)).toBe(true)
  })
})

describe('castSpellAt (aimed spells)', () => {
  const mage = makeTestUnit({ id: 'a1', name: 'Mira', tile: { x: 1, y: 2 }, mp: 20, maxMp: 20, spellPower: 4, spells: ['fireball'] })
  const target = makeTestUnit({ id: 'e1', side: 'enemy', name: 'Skeleton', tile: { x: 3, y: 2 }, hp: 30, maxHp: 30 })

  it('casts at the tile and the caster is done for the turn', () => {
    const after = castSpellAt(makeTestBattle([mage, bram, target]), 'a1', 'fireball', { x: 3, y: 2 }, dice())
    expect(findUnit(after, 'e1')!.hp).toBeLessThan(30)
    expect(findUnit(after, 'a1')!.acted).toBe(true)
  })

  it('puts the cast’s power on every hit, and a fizzle uses no MP but the turn', () => {
    const battle = makeTestBattle([{ ...mage, resistance: 10 }, bram, target])
    // 3 + 4 spell power - 1 resistance = 6, times 1.25 = 7.5, rounded to 8.
    expect(findUnit(castSpellAt(battle, 'a1', 'fireball', { x: 3, y: 2 }, dice(), perfectCast(battle, 'fireball')), 'e1')!.hp).toBe(30 - 8)
    const fizzled = castSpellAt(battle, 'a1', 'fireball', { x: 3, y: 2 }, dice(), mistyped)
    expect(findUnit(fizzled, 'e1')!.hp).toBe(30)
    expect(findUnit(fizzled, 'a1')).toMatchObject({ mp: 20, acted: true })
    expect(fizzled.log).toEqual(['Mira’s Fireball fizzles. No MP or crystals are used.'])
  })

  it('does nothing for an unknown spell, a tile that can’t be aimed at, or someone who already acted', () => {
    const battle = makeTestBattle([mage, bram, target])
    expect(castSpellAt(battle, 'a1', 'meteor', { x: 3, y: 2 }, dice())).toBe(battle)
    expect(castSpellAt(battle, 'a1', 'fireball', { x: 7, y: 5 }, dice())).toBe(battle)
    const acted = makeTestBattle([{ ...mage, acted: true }, bram, target])
    expect(castSpellAt(acted, 'a1', 'fireball', { x: 3, y: 2 }, dice())).toBe(acted)
  })
})
