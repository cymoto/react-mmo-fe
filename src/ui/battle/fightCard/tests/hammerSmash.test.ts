import { describe, expect, it } from 'vitest'
import { SMASH_SHAKE, SMASH_TIMING } from '../../../../config/hammerSmash'
import { JUMP_AT_MS, SCENE_MS } from '../fightTimings'
import { cardMsFor, hitAtMsFor, playsSmash, shakeKeyframes, smashBodyKeyframes, smashFrameKeyframes, smashTimes } from '../hammerSmash'
import { testEnemy, testUnit } from '../../tests/fixtures'
import { troopUnit } from '../../../../battle/garrison/troops'

const hammerer = testUnit({ weapon: 'great-hammer' })
const swordsman = testUnit({ weapon: 'short-sword' })

describe('playsSmash', () => {
  it('is true for a normal attack with the great hammer', () => {
    expect(playsSmash(hammerer, 'attacks')).toBe(true)
  })

  it('is true for a tiered great hammer too', () => {
    expect(playsSmash(testUnit({ weapon: 'great-hammer@onyx' }), 'attacks')).toBe(true)
  })

  it('is false for other weapons, for spells, and for no one', () => {
    expect(playsSmash(swordsman, 'attacks')).toBe(false)
    expect(playsSmash(hammerer, 'casts Heal')).toBe(false)
    expect(playsSmash(undefined, 'attacks')).toBe(false)
  })

  it('plays for the pirate mercenary troop, who swings the great hammer', () => {
    expect(playsSmash(troopUnit('pirate', 1, 'troop-pirate-1', { x: 0, y: 0 }), 'attacks')).toBe(true)
  })

  it('is true for Penelope’s spiked club, which smashes like the great hammer (n: a bigger, slower windup)', () => {
    const penelope = testUnit({ uniqueHeroId: 'penelope', weapon: null })
    expect(playsSmash(penelope, 'attacks')).toBe(true)
    expect(playsSmash(penelope, 'casts Heal')).toBe(false)
    expect(playsSmash(testUnit({ uniqueHeroId: 'vairess', weapon: null }), 'attacks')).toBe(false)
  })

  it('counts a troop or bandit carrying a great hammer in its outfit', () => {
    const bandit = testEnemy({ kind: 'bandit', outfit: { armor: 'leather-armor', weapon: 'great-hammer' } })
    expect(playsSmash(bandit, 'attacks')).toBe(true)
  })
})

describe('smashTimes', () => {
  const times = smashTimes()

  it('adds the beats up in order: windup, hold, smash, then stays down and recovers', () => {
    expect(times.topMs).toBe(SMASH_TIMING.windupMs)
    expect(times.dropMs).toBe(SMASH_TIMING.windupMs + SMASH_TIMING.holdMs)
    expect(times.impactMs).toBe(times.dropMs + SMASH_TIMING.smashMs)
    expect(times.liftMs).toBe(times.impactMs + SMASH_TIMING.stayDownMs)
    expect(times.totalMs).toBe(times.liftMs + SMASH_TIMING.recoverMs)
  })

  it('lands well after a normal hop would, and keeps the card up past the whole motion and the shake', () => {
    expect(times.impactMs).toBeGreaterThan(JUMP_AT_MS)
    expect(times.cardMs).toBeGreaterThanOrEqual(times.totalMs)
    expect(times.cardMs).toBeGreaterThanOrEqual(times.impactMs + SMASH_SHAKE.ms)
  })
})

describe('hitAtMsFor and cardMsFor', () => {
  it('a smash hits at its impact and keeps the card up longer', () => {
    expect(hitAtMsFor(hammerer, 'attacks')).toBe(smashTimes().impactMs)
    expect(cardMsFor(hammerer, 'attacks')).toBe(smashTimes().cardMs)
  })

  it('anything else hits at the top of the hop and keeps the usual card length', () => {
    expect(hitAtMsFor(swordsman, 'attacks')).toBe(JUMP_AT_MS)
    expect(cardMsFor(swordsman, 'attacks')).toBe(SCENE_MS)
  })
})

describe('the keyframes', () => {
  const times = smashTimes()
  const offsets = (frames: Keyframe[]) => frames.map((frame) => frame.offset)

  it('moves the body through the beats, starting and ending where it stood', () => {
    const body = smashBodyKeyframes(times)
    expect(offsets(body)).toEqual([0, times.topMs / times.totalMs, times.dropMs / times.totalMs, times.impactMs / times.totalMs, times.liftMs / times.totalMs, 1])
    expect(body[0].transform).toBe(body[body.length - 1].transform)
    // Leaning back (a minus turn) at the top, tipped forward (a plus turn) as it lands.
    expect(body[1].transform).toContain('rotate(-')
    expect(body[3].transform).not.toContain('rotate(-')
  })

  it('shows frame 1 for the windup, holds frame 2 at the top, then frame 3 for the drop and frame 4 from the impact on', () => {
    const frames = smashFrameKeyframes(times)
    expect(frames.map((frame) => frame.backgroundPositionX)).toEqual(['0%', '33.333%', '66.667%', '100%', '100%'])
    expect(offsets(frames)).toEqual([0, times.topMs / times.totalMs, times.dropMs / times.totalMs, times.impactMs / times.totalMs, 1])
    // Each frame is held until the next one (no sliding between frames).
    for (const frame of frames.slice(0, -1)) expect(frame.easing).toBe('step-end')
  })

  it('shakes back and forth, dying down, and ends still', () => {
    const shake = shakeKeyframes()
    expect(shake).toHaveLength(SMASH_SHAKE.jolts + 2)
    expect(shake[0].transform).toBe('translate(0px, 0px)')
    expect(shake[shake.length - 1].transform).toBe('translate(0px, 0px)')
    expect(shake[1].transform).toBe(`translate(${SMASH_SHAKE.px}px, ${SMASH_SHAKE.px / 2}px)`)
  })
})

// The smash's timings are tunable (src/config/hammerSmash.ts), and its keyframes divide by the
// whole time. The browser's element.animate throws on an offset that isn't a number from 0 to 1,
// and a throw while the card draws can take the page down, so dialling every beat to 0 must still work.
describe('the smash keyframes with every beat dialled to 0', () => {
  const noTime = { ...SMASH_TIMING, windupMs: 0, holdMs: 0, smashMs: 0, stayDownMs: 0, recoverMs: 0 }
  const offsetsOf = (frames: Keyframe[]) => frames.map((frame) => frame.offset as number)

  it.each([
    ['body', () => smashBodyKeyframes(smashTimes(noTime))],
    ['sprite frame', () => smashFrameKeyframes(smashTimes(noTime))],
  ])('keeps every %s offset a number from 0 to 1, never going back', (_, frames) => {
    const offsets = offsetsOf(frames())
    for (const offset of offsets) expect(offset >= 0 && offset <= 1).toBe(true)
    offsets.forEach((offset, i) => i > 0 && expect(offset).toBeGreaterThanOrEqual(offsets[i - 1]))
  })
})
