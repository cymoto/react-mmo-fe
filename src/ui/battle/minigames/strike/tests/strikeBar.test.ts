import { describe, expect, it } from 'vitest'
import { GREEN_HALF_WIDTH, YELLOW_HALF_WIDTH } from '../../../../../config/strikeGame'
import { barGradient, markerPlacement } from '../strikeBar'
import { sliderTimeUp } from '../strikeSlider'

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
