/** Writes a number of seconds as text, like "2 hours 5 minutes" or "40 seconds". */
export const formatDuration = (givenSeconds: number): string => {
  // Whole seconds only, and never under 0 (a time under 0, or not a number, is 0 seconds), so it never reads as "".
  const totalSeconds = givenSeconds > 0 ? Math.floor(givenSeconds) : 0
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  // Under a minute, the seconds are worth showing. Past that they're just noise.
  if (hours === 0 && minutes === 0) return plural(seconds, 'second')
  const parts = [hours > 0 ? plural(hours, 'hour') : '', minutes > 0 ? plural(minutes, 'minute') : '']
  return parts.filter(Boolean).join(' ')
}

/** "1 hour", "2 hours". */
const plural = (count: number, word: string): string => {
  return `${count} ${word}${count === 1 ? '' : 's'}`
}
