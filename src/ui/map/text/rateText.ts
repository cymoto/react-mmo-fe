/** A per-second rate as short text: "3", "0.1", "0.05" (at most two decimal places), or "0" when nothing is made. */
export const rateText = (perSecond: number): string => {
  if (perSecond === 0) return '0'
  return String(Math.round(perSecond * 100) / 100)
}
