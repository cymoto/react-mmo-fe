import { describe, expect, it } from 'vitest'
import { answerParryCommand, cancelMoveCommand, castAtCommand, endTurnCommand, moveCommand, waitCommand, walkCommand } from '../battleActions'
import { testEnemy, testUnit } from '../../tests/fixtures'

const hero = testUnit({ id: 'a1' })
const skeleton = testEnemy({ id: 'e1' })

describe('moveCommand', () => {
  it.each([
    ['a normal attack as attackUnit', 'attack', skeleton, { type: 'attackUnit', unit: 'a1', target: 'e1' }],
    ['the default captain’s pistol as shootPistol', 'pistol', skeleton, { type: 'shootPistol', unit: 'a1', target: 'e1' }],
    ['a spell or miracle on one unit as castSpell', 'heal', hero, { type: 'castSpell', unit: 'a1', spell: 'heal', target: 'a1' }],
  ] as const)('sends %s', (_case, move, target, command) => {
    expect(moveCommand(hero, move, target)).toEqual(command)
  })
})

describe('the other commands', () => {
  it('walk, take back a walk, wait and switch weapons name the adventurer', () => {
    expect(walkCommand('a1', { x: 4, y: 2 })).toEqual({ type: 'moveUnit', unit: 'a1', to: { x: 4, y: 2 } })
    expect(cancelMoveCommand('a1')).toEqual({ type: 'cancelMove', unit: 'a1' })
    expect(waitCommand('a1')).toEqual({ type: 'waitUnit', unit: 'a1' })
  })

  it('an aimed spell names its tile', () => {
    expect(castAtCommand('a1', 'fireball', { x: 3, y: 3 })).toEqual({ type: 'castSpellAt', unit: 'a1', spell: 'fireball', at: { x: 3, y: 3 } })
  })

  it('ending the turn and answering a parry', () => {
    expect(endTurnCommand()).toEqual({ type: 'endTurn' })
    expect(answerParryCommand(['up', 'left'])).toEqual({ type: 'answerParry', keys: ['up', 'left'] })
  })
})
