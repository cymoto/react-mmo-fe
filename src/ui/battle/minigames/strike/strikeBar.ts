/**
 * How the strike game's bar is drawn (StrikeCard.tsx): its red, yellow and green
 * zones as one CSS gradient, and where the marker sits along it. Places on the
 * bar go from -1 (the left end) through 0 (the middle) to 1 (the right end), as
 * in strikeSlider.ts.
 */
import type { StrikeZones } from '../../../../battle/minigames/strikeAttempt'
import { GREEN_HALF_WIDTH, YELLOW_HALF_WIDTH } from '../../../../config/strikeGame'

/** Where to draw the marker along the bar, as a CSS left percent: -1 is "0%", 0 is "50%", 1 is "100%". */
export const markerPlacement = (position: number): string => {
  return `${Math.round((50 + position * 50) * 100) / 100}%`
}

/** The zones with a normal weapon, for drawing the bar when no others are given. */
const NORMAL_ZONES: StrikeZones = { greenHalfWidth: GREEN_HALF_WIDTH, yellowHalfWidth: YELLOW_HALF_WIDTH }

/**
 * The bar's colours as one CSS gradient, from the zone widths (the attacker's, from
 * strikeZonesFor in battle/strikeAttempt.ts; the config's normal ones if left out):
 * red, yellow, green, yellow, red, with hard edges between them (two colour stops at the same place).
 */
export const barGradient = (zones: StrikeZones = NORMAL_ZONES): string => {
  const red = 'var(--strike-red)'
  const yellow = 'var(--strike-yellow)'
  const green = 'var(--strike-green)'
  const yellowFrom = percentFromMiddle(-zones.yellowHalfWidth)
  const greenFrom = percentFromMiddle(-zones.greenHalfWidth)
  const greenTo = percentFromMiddle(zones.greenHalfWidth)
  const yellowTo = percentFromMiddle(zones.yellowHalfWidth)
  const stops = [
    `${red} 0%`, `${red} ${yellowFrom}%`,
    `${yellow} ${yellowFrom}%`, `${yellow} ${greenFrom}%`,
    `${green} ${greenFrom}%`, `${green} ${greenTo}%`,
    `${yellow} ${greenTo}%`, `${yellow} ${yellowTo}%`,
    `${red} ${yellowTo}%`, `${red} 100%`,
  ]
  return `linear-gradient(to right, ${stops.join(', ')})`
}

/** A place on the bar (-1 to 1) as a percent across it (0 to 100). */
const percentFromMiddle = (position: number): number => {
  return 50 + position * 50
}
