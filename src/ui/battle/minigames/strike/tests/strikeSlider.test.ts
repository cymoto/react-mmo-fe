import { describe, expect, it } from 'vitest'
import { CALM_MAX, CALM_PER_STRENGTH, CALM_PER_TOUGHNESS, GREEN_HALF_WIDTH, SLIDER_WAVES, STRIKE_DIFFICULTIES, YELLOW_HALF_WIDTH } from '../../../../../config/strikeGame'
import { DETERMINATION_STRIKE_CALM } from '../../../../../config/miracles'
import { barGradient, markerPlacement, randomSliderPath, restlessness, sliderAt, sliderTimeUp, strikeCalm } from '../strikeSlider'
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
  const travel = (p: ReturnType<typeof randomSliderPath>) => {
    let total = 0
    for (let ms = 10; ms < 4000; ms += 10) total += Math.abs(sliderAt(p, ms, 1) - sliderAt(p, ms - 10, 1))
    return total
  }

  it('normal difficulty is exactly the same path as before', () => {
    expect(randomSliderPath(random(), 0.7, STRIKE_DIFFICULTIES.normal)).toEqual(randomSliderPath(random(), 0.7))
  })

  it('a brutal weapon moves faster, jitters more, and covers more ground, even for a calm, strong fighter', () => {
    const normal = randomSliderPath(random(), 0.55)
    const brutal = randomSliderPath(random(), 0.55, STRIKE_DIFFICULTIES.brutal)
    const jitterShare = (p: typeof normal) => p.waves.filter((_, i) => SLIDER_WAVES[i].calmable).reduce((sum, wave) => sum + wave.share, 0)
    expect(brutal.pace).toBeGreaterThan(normal.pace)
    expect(jitterShare(brutal)).toBeGreaterThan(jitterShare(normal))
    expect(brutal.waves.reduce((sum, wave) => sum + wave.share, 0)).toBeCloseTo(1)
    expect(travel(brutal)).toBeGreaterThan(travel(normal))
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
