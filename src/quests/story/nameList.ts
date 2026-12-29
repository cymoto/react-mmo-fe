/**
 * Joining names the way a sentence does: "Mira", "Mira and Bram", "Mira, Bram and Tess".
 * Used for {voters} in story text and for lines like "Mira and Bram feel stronger".
 */

/** The names joined with commas and a last "and". An empty list gives "". */
export const nameList = (names: readonly string[]): string => {
  if (names.length <= 1) return names[0] ?? ''
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
}
