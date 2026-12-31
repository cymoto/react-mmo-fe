/**
 * Pulls the examples out of a README, so tests can check that every example in it really
 * works: a mistake in a README is a mistake someone will copy. Only test files use this.
 */

/** Every ```json block in the markdown, parsed. A block that isn't valid JSON throws, naming its number. */
export const jsonBlocks = (markdown: string): unknown[] => {
  // The regular expression finds each block that starts with ```json on its own line and ends at the next ```.
  const blocks = [...markdown.matchAll(/^\s*```json\n([\s\S]*?)^\s*```/gm)].map((match) => match[1])
  return blocks.map((block, index) => parseExample(block, `json block ${index + 1}`))
}

/** One row of a README table: the name in its first cell, and the JSON example in its second. */
export interface TableExample {
  name: string
  example: unknown
}

/**
 * The rows of the table under a "## heading" (up to the next heading): each row's first
 * cell (without its `backticks`) and the JSON in backticks in its second cell, parsed.
 */
export const tableExamples = (markdown: string, heading: string): TableExample[] => {
  const section = sectionUnder(markdown, heading)
  const rows = section.split('\n').filter((line) => line.startsWith('|'))
  // The first two rows are the table's heading and the |---| line under it.
  return rows.slice(2).map((row) => {
    const cells = row.split('|').map((cell) => cell.trim())
    const name = cells[1].replace(/`/g, '')
    const code = /`(.+)`/.exec(cells[2])?.[1] ?? ''
    return { name, example: parseExample(code, `the "${name}" row under "${heading}"`) }
  })
}

/** The markdown from a "## heading" line up to the next heading of any level (or the end). */
const sectionUnder = (markdown: string, heading: string): string => {
  const start = markdown.indexOf(`\n## ${heading}\n`)
  if (start === -1) throw new Error(`The README has no "## ${heading}" section.`)
  const rest = markdown.slice(start + 1)
  // search finds where the next line starting with # (##, ###...) begins, after this heading's own line.
  const next = rest.slice(1).search(/\n#+ /)
  return next === -1 ? rest : rest.slice(0, next + 1)
}

/** JSON.parse, with a message naming the example when it isn't valid JSON. */
const parseExample = (text: string, what: string): unknown => {
  try {
    return JSON.parse(text)
  } catch (error) {
    throw new Error(`The README's ${what} isn’t valid JSON: ${(error as Error).message}`)
  }
}
