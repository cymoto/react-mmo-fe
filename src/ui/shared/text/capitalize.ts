/** "the stolen bell of Ashmoor" -> "The stolen bell of Ashmoor", for headings. */
export const capitalize = (text: string): string => {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/** "Hits one enemy" -> "hits one enemy", so a sentence can sit in the middle of a line. */
export const lowerFirst = (text: string): string => {
  return text.charAt(0).toLowerCase() + text.slice(1)
}
