import { describe, expect, it } from 'vitest'
import type { ParryArrow } from '../../../../../battle/attacks/parry'
import { blocksSoFar, arrowWindowMs, finishedAnswer, firstBeat, pressArrow, shownArrow, showArrow, slotLooks } from '../parryBeats'

const arrows: ParryArrow[] = ['up', 'left', 'down', 'right']

describe('a parry beat', () => {
  it('starts with no arrow shown yet (the attacker is still winding up)', () => {
    expect(shownArrow(arrows, firstBeat())).toBeUndefined()
  })

  it('shows the arrow for the beat once the attack lands', () => {
    expect(shownArrow(arrows, showArrow(firstBeat()))).toBe('up')
  })

  it('moves to the next arrow, hidden again, after a right press', () => {
    const next = pressArrow(showArrow(firstBeat()), 'up')
    expect(next.pressed).toEqual(['up'])
    expect(shownArrow(arrows, next)).toBeUndefined()
    expect(shownArrow(arrows, showArrow(next))).toBe('left')
  })

  it('ignores a press while no arrow is shown', () => {
    expect(pressArrow(firstBeat(), 'up')).toEqual(firstBeat())
  })
})

// When an answer is ready is isAnswerReady's rule (tested in parryKeys.test.ts); this only hands the presses on.
describe('finishedAnswer', () => {
  it('waits with null until the answer is ready, then answers with the presses', () => {
    expect(finishedAnswer(arrows, { pressed: ['up', 'left'], showing: false })).toBeNull()
    expect(finishedAnswer(arrows, { pressed: ['up', 'right'], showing: false })).toEqual(['up', 'right'])
  })
})

describe('slotLooks', () => {
  it('hides the arrows still to come, shows the current one and marks the pressed ones', () => {
    const beat = showArrow(pressArrow(showArrow(firstBeat()), 'up'))
    expect(slotLooks(arrows, beat)).toEqual(['done', 'current', 'hidden', 'hidden'])
  })

  it('shows no current slot during the wind-up', () => {
    expect(slotLooks(arrows, firstBeat())).toEqual(['hidden', 'hidden', 'hidden', 'hidden'])
  })
})

describe('arrowWindowMs', () => {
  it('gives the normal window at normal fight speed, and more when slow', () => {
    expect(arrowWindowMs(1)).toBe(900)
    expect(arrowWindowMs(1.5)).toBe(1350)
  })

  it('never gets shorter than the fair minimum, even at fast speed', () => {
    expect(arrowWindowMs(0.5)).toBe(700)
  })
})

describe('blocksSoFar', () => {
  it('counts the arrows pressed right so far (each is one blocked swing)', () => {
    expect(blocksSoFar(['up', 'left', 'down'], { pressed: [], showing: true })).toBe(0)
    expect(blocksSoFar(['up', 'left', 'down'], { pressed: ['up', 'left'], showing: false })).toBe(2)
    expect(blocksSoFar(['up', 'left', 'down'], { pressed: ['up', 'right'], showing: true })).toBe(1)
  })
})
