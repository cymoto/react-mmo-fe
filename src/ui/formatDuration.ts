/** Writes a number of seconds as text, like "2 hours 5 minutes" or "40 seconds". */
export function formatDuration(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  // Under a minute, the seconds are worth showing. Past that they're just noise.
  if (hours === 0 && minutes === 0) return plural(seconds, 'second')
  const parts = [hours > 0 ? plural(hours, 'hour') : '', minutes > 0 ? plural(minutes, 'minute') : '']
  return parts.filter(Boolean).join(' ')
}

/** "1 hour", "2 hours". */
function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? '' : 's'}`
}
