/** "the stolen bell of Ashmoor" -> "The stolen bell of Ashmoor", for headings. */
export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}
