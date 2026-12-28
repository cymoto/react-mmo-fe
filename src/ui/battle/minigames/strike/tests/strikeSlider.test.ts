import { describe, expect, it } from 'vitest'
import { CALM_MAX, CALM_PER_STRENGTH, CALM_PER_TOUGHNESS, GREEN_HALF_WIDTH, HAMMER_MOMENTUM, SLIDER_WAVES, STRIKE_DIFFICULTIES, YELLOW_HALF_WIDTH } from '../../../../../config/strikeGame'
import { DETERMINATION_STRIKE_CALM } from '../../../../../config/miracles'
import { barGradient, barRoom, markerPlacement, steeredMarker, randomSliderPath, restlessness, sliderAt, sliderTimeUp, strikeCalm } from '../strikeSlider'
import { testUnit } from '../../../tests/fixtures'

/** Random numbers that go round a fixed list, so a test path is always the same. */
function listRandom(values: number[]): () => number {
  let next = 0
  return () => values[next++ % values.length]
}

describe('strikeCalm: how much Toughness and Strength calm the marker', () => {
  it('is 0 with neither (and for a unit from an older save that has no such fields)', () => {
    expect(strikeCalm(testUnit({ toughness: 0, strength: 0 }))).toBe(0)
    expect(strikeCalm(testUnit())).toBe(0)
  })

  it('grows with each point of either, up to CALM_MAX', () => {
    expect(strikeCalm(testUnit({ toughness: 2, strength: 3 }))).toBeCloseTo(2 * CALM_PER_TOUGHNESS + 3 * CALM_PER_STRENGTH)
    expect(strikeCalm(testUnit({ toughness: 3 }))).toBeGreaterThan(strikeCalm(testUnit({ toughness: 1 })))
    expect(strikeCalm(testUnit({ toughness: 99, strength: 99 }))).toBe(CALM_MAX)
  })
})

describe('restlessness: how wild the marker is, as a multiplier', () => {
  it('is 1 for a unit with no Toughness, Strength or Determination', () => {
    expect(restlessness(testUnit())).toBe(1)
  })

  it('is lower for a tougher, stronger unit, and lower again with Determination', () => {
    const strong = testUnit({ toughness: 4, strength: 4 })
    expect(restlessness(strong)).toBeCloseTo(1 - strikeCalm(strong))
    expect(restlessness({ ...strong, determinationTurns: 2 })).toBeCloseTo((1 - strikeCalm(strong)) * DETERMINATION_STRIKE_CALM)
  })
})

describe('the marker’s path', () => {
  const path = randomSliderPath(listRandom([0.5, 0.25, 0.75]), 1)

  it('stays on the bar (from -1 to 1) the whole time', () => {
    for (let ms = 0; ms < 8000; ms += 37) {
      const at = sliderAt(path, ms, 1)
      expect(at).toBeGreaterThanOrEqual(-1)
      expect(at).toBeLessThanOrEqual(1)
    }
  })

  it('moves about (it doesn’t sit still)', () => {
    const places = [0, 500, 1000, 1500].map((ms) => sliderAt(path, ms, 1))
    expect(new Set(places.map((place) => place.toFixed(3))).size).toBeGreaterThan(1)
  })

  it('a calm path has less jitter: its quick waves are smaller and it moves slower', () => {
    const calm = randomSliderPath(listRandom([0.5, 0.25, 0.75]), 0.5)
    const jitterShare = (p: typeof path) => p.waves.filter((_, i) => SLIDER_WAVES[i].calmable).reduce((sum, wave) => sum + wave.share, 0)
    expect(jitterShare(calm)).toBeLessThan(jitterShare(path))
    expect(calm.pace).toBeLessThan(path.pace)
    // The shares still add up to 1, so the big sweep still crosses the whole bar.
    expect(calm.waves.reduce((sum, wave) => sum + wave.share, 0)).toBeCloseTo(1)
  })

  it('a calmer path covers less ground in the same time', () => {
    const wild = randomSliderPath(listRandom([0.5, 0.25, 0.75]), 1)
    const calm = randomSliderPath(listRandom([0.5, 0.25, 0.75]), 0.5)
    const travel = (p: typeof path) => {
      let total = 0
      for (let ms = 10; ms < 4000; ms += 10) total += Math.abs(sliderAt(p, ms, 1) - sliderAt(p, ms - 10, 1))
      return total
    }
    expect(travel(calm)).toBeLessThan(travel(wild))
  })
})

describe('a harder weapon’s marker (strike difficulty)', () => {
  const random = () => listRandom([0.5, 0.25, 0.75])
  it('normal difficulty is exactly the same path as before', () => {
    expect(randomSliderPath(random(), 0.7, STRIKE_DIFFICULTIES.normal)).toEqual(randomSliderPath(random(), 0.7))
  })

  it('a brutal weapon (the great hammer) moves by momentum instead of waves, and goes faster', () => {
    const normal = randomSliderPath(random(), 0.55)
    const brutal = randomSliderPath(random(), 0.55, STRIKE_DIFFICULTIES.brutal)
    expect(normal.momentum).toBeUndefined()
    expect(brutal.momentum).toBeDefined()
    expect(brutal.pace).toBeGreaterThan(normal.pace)
  })
})

describe('the great hammer’s marker: momentum (n: "make it move by applying acceleration")', () => {
  // Real randomness is fine here: the tests check rules that hold for any path.
  const paths = Array.from({ length: 20 }, () => randomSliderPath(Math.random, 1, STRIKE_DIFFICULTIES.brutal))
  const STEP = 10
  const placesOf = (p: (typeof paths)[number]) => Array.from({ length: 400 }, (_, i) => sliderAt(p, i * STEP, 1))

  it('always stays on the bar', () => {
    for (const p of paths) for (const at of placesOf(p)) expect(Math.abs(at)).toBeLessThanOrEqual(1)
  })

  it('never goes faster than its top speed', () => {
    for (const p of paths) {
      const places = placesOf(p)
      for (let i = 1; i < places.length; i++) {
        expect(Math.abs(places[i] - places[i - 1])).toBeLessThanOrEqual(HAMMER_MOMENTUM.maxSpeed * p.pace * (STEP / 1000) + 1e-9)
      }
    }
  })

  it('speeds up and slows down gradually: away from the ends, its speed never changes by more than the strongest push allows', () => {
    const most = HAMMER_MOMENTUM.accelMax * (STEP / 1000) * (STEP / 1000)
    for (const p of paths) {
      const places = placesOf(p)
      for (let i = 2; i < places.length; i++) {
        const nearEnd = [places[i], places[i - 1], places[i - 2]].some((at) => Math.abs(at) > 0.97)
        if (nearEnd) continue
        const change = places[i] - 2 * places[i - 1] + places[i - 2]
        expect(Math.abs(change)).toBeLessThanOrEqual(most * p.pace * p.pace * 1.5 + 1e-9)
      }
    }
  })

  it('the same random numbers give the same path', () => {
    const a = randomSliderPath(listRandom([0.1, 0.9, 0.4, 0.7]), 1, STRIKE_DIFFICULTIES.brutal)
    const b = randomSliderPath(listRandom([0.1, 0.9, 0.4, 0.7]), 1, STRIKE_DIFFICULTIES.brutal)
    expect([0, 500, 1500, 3000].map((ms) => sliderAt(a, ms, 1))).toEqual([0, 500, 1500, 3000].map((ms) => sliderAt(b, ms, 1)))
  })

  it('a calmer hero (more Strength and Toughness) gets a slower marker', () => {
    const travel = (p: (typeof paths)[number]) => placesOf(p).reduce((sum, at, i, all) => (i ? sum + Math.abs(at - all[i - 1]) : 0), 0)
    const wild = randomSliderPath(listRandom([0.1, 0.9, 0.4, 0.7]), 1, STRIKE_DIFFICULTIES.brutal)
    const calm = randomSliderPath(listRandom([0.1, 0.9, 0.4, 0.7]), 0.5, STRIKE_DIFFICULTIES.brutal)
    expect(travel(calm)).toBeLessThan(travel(wild))
  })
})

describe('the bar on screen', () => {
  it('puts the marker at 0% on the left end, 50% in the middle and 100% on the right end', () => {
    expect(markerPlacement(-1)).toBe('0%')
    expect(markerPlacement(0)).toBe('50%')
    expect(markerPlacement(1)).toBe('100%')
  })

  it('paints red, yellow, green, yellow, red at the zone edges', () => {
    const greenFrom = 50 - GREEN_HALF_WIDTH * 50
    const yellowFrom = 50 - YELLOW_HALF_WIDTH * 50
    const gradient = barGradient()
    expect(gradient).toContain(`${yellowFrom}%`)
    expect(gradient).toContain(`${greenFrom}%`)
    expect(gradient.startsWith('linear-gradient(to right')).toBe(true)
  })

  it('paints a narrower green and yellow for a weapon with narrower zones', () => {
    const gradient = barGradient({ greenHalfWidth: 0.1, yellowHalfWidth: 0.3 })
    expect(gradient).toContain('45%')
    expect(gradient).toContain('35%')
    expect(gradient).not.toContain(`${50 - GREEN_HALF_WIDTH * 50}%`)
  })

  it('says when time is up', () => {
    expect(sliderTimeUp(3999, 4000)).toBe(false)
    expect(sliderTimeUp(4000, 4000)).toBe(true)
  })
})

describe('barRoom and steeredMarker: the keys push the marker but never off the bar', () => {
  it('gives the push room up to each end of the bar from where the marker is', () => {
    const room = barRoom(0.5, 1.2)
    expect(room.low).toBeCloseTo(-1.2)
    expect(room.high).toBeCloseTo(0.5)
  })

  it('never gives more room than maxOffset', () => {
    expect(barRoom(0, 0.3)).toEqual({ low: -0.3, high: 0.3 })
  })

  it('adds the push to the marker, kept on the bar', () => {
    expect(steeredMarker(0.2, 0.3)).toBeCloseTo(0.5)
    expect(steeredMarker(0.9, 0.5)).toBe(1)
    expect(steeredMarker(-0.9, -0.5)).toBe(-1)
  })
})
