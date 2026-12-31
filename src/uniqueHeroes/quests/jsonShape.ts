/**
 * A small JSON Schema reader: checks that a piece of JSON has the shape a schema describes, and
 * says what's wrong in plain words, with the place in the file, like
 *   at scenes.inn.lines[2]: "speker" isn’t a field here (did you mean "speaker"?). It can have: speaker, side, text.
 *
 * JSON Schema is a standard way to write down what a JSON file should hold (which fields, what
 * kind of value each is). Editors like VS Code read the same schema file to autocomplete and
 * underline mistakes as you type, so one file (data/quest.schema.json) serves both the editor and
 * the game. This reads only the parts of the standard that file uses:
 * type, properties, required, additionalProperties, items, enum, const, minimum, oneOf and $ref.
 * Anything else in a schema (like description, which is only help text) is skipped.
 *
 * Plain functions with no files or React: the JSON and the schema are handed in.
 */

/** The kinds of JSON value a schema's `type` can name. */
export type JsonType = 'object' | 'array' | 'string' | 'number' | 'integer' | 'boolean' | 'null'

/** One schema (or one part of one), with only the keywords this reader understands. */
export interface JsonSchema {
  type?: JsonType | JsonType[]
  /** The fields an object may have, each with its own schema. */
  properties?: Record<string, JsonSchema>
  /** The fields an object must have. */
  required?: string[]
  /** false: no fields but `properties`. A schema: every other field must have that shape (used for "a map of ids to scenes"). */
  additionalProperties?: boolean | JsonSchema
  /** The shape of every item in a list. */
  items?: JsonSchema
  /** The only values allowed. */
  enum?: unknown[]
  /** The one value allowed (how a scene's "kind" picks its shape). */
  const?: unknown
  /** The least a number may be. */
  minimum?: number
  /** The value must have one of these shapes. */
  oneOf?: JsonSchema[]
  /** Use the schema at this place instead, like "#/definitions/line". */
  $ref?: string
  /** Named schemas for $ref to point at. */
  definitions?: Record<string, JsonSchema>
  /** Help text for people and editors: not checked. */
  description?: string
  [other: string]: unknown
}

/** Where a value is in the file, as its keys and list places from the top, like ['scenes', 'inn', 'lines', 2]. */
type JsonPath = (string | number)[]

/** Every mistake in this JSON's shape, in plain words, each starting with where it is (none: an empty list). */
export const shapeProblems = (value: unknown, schema: JsonSchema): string[] => {
  return problemsAt(value, schema, [], schema)
}

/** The mistakes of one value against one schema. `root` is the whole schema, for $ref. */
const problemsAt = (value: unknown, schema: JsonSchema, path: JsonPath, root: JsonSchema): string[] => {
  if (schema.$ref) return problemsAt(value, resolveRef(schema.$ref, root), path, root)
  if (schema.oneOf) return oneOfProblems(value, schema.oneOf, path, root)
  const where = placeName(path)
  if (schema.const !== undefined && value !== schema.const) return [`${where}: it’s ${shown(value)}, but it should be ${shown(schema.const)}.`]
  if (schema.enum && !schema.enum.includes(value)) return [`${where}: it’s ${shown(value)}, but it should be one of ${schema.enum.map(shown).join(', ')}.`]
  const types = typesOf(schema)
  if (types.length > 0 && !types.some((type) => isOfType(value, type))) {
    return [`${where}: it should be ${types.map(typeWords).join(' or ')}, but it’s ${valueWords(value)}.`]
  }
  if (typeof value === 'number' && schema.minimum !== undefined && value < schema.minimum) return [`${where}: it should be at least ${schema.minimum}, but it’s ${value}.`]
  if (Array.isArray(value) && schema.items) return value.flatMap((item, index) => problemsAt(item, schema.items!, [...path, index], root))
  if (isObject(value)) return objectProblems(value, schema, path, root)
  return []
}

/** The schema a $ref like "#/definitions/line" points at, inside the whole schema. */
const resolveRef = (ref: string, root: JsonSchema): JsonSchema => {
  const keys = ref.replace(/^#\/?/, '').split('/').filter((key) => key !== '')
  // Walks down the schema one key at a time: "#/definitions/line" is root.definitions.line.
  const found = keys.reduce<unknown>((part, key) => (isObject(part) ? part[key] : undefined), root)
  if (!isObject(found)) throw new Error(`The schema’s $ref "${ref}" points at nothing.`)
  return found as JsonSchema
}

// ---------------------------------------------------------------------------
// Objects
// ---------------------------------------------------------------------------

/**
 * An object's missing fields, unknown fields, and the mistakes inside each field. A misspelled
 * field is told once: "speker" isn't a field (did you mean "speaker"?), not also "it needs speaker".
 */
const objectProblems = (value: Record<string, unknown>, schema: JsonSchema, path: JsonPath, root: JsonSchema): string[] => {
  const where = placeName(path)
  const known = schema.properties ?? {}
  const knownKeys = Object.keys(known)
  const unknownKeys = schema.additionalProperties === false ? Object.keys(value).filter((key) => !Object.hasOwn(known, key)) : []
  const guesses = new Set(unknownKeys.map((key) => closestKey(key, knownKeys)))
  const missing = (schema.required ?? []).filter((key) => !Object.hasOwn(value, key) && !guesses.has(key))
  const problems = missing.map((key) => `${where}: it needs "${key}".`)
  for (const [key, field] of Object.entries(value)) {
    if (Object.hasOwn(known, key)) problems.push(...problemsAt(field, known[key], [...path, key], root))
    else if (isObject(schema.additionalProperties)) problems.push(...problemsAt(field, schema.additionalProperties, [...path, key], root))
    else if (schema.additionalProperties === false) problems.push(unknownFieldProblem(where, key, knownKeys))
  }
  return problems
}

/** The message for a field the schema doesn't have: a guess at the one meant, and every field it can have. */
const unknownFieldProblem = (where: string, key: string, knownKeys: string[]): string => {
  const guess = closestKey(key, knownKeys)
  const guessPart = guess ? ` (did you mean "${guess}"?)` : ''
  return `${where}: "${key}" isn’t a field here${guessPart}. It can have: ${knownKeys.join(', ')}.`
}

/** The known field most like a misspelled one (at most 2 letters off), or undefined. */
const closestKey = (key: string, knownKeys: string[]): string | undefined => {
  const ranked = knownKeys.map((known) => ({ known, distance: editDistance(key.toLowerCase(), known.toLowerCase()) })).sort((a, b) => a.distance - b.distance)
  return ranked[0] && ranked[0].distance <= 2 ? ranked[0].known : undefined
}

/**
 * How many letters must be added, taken out, swapped for others or swapped round to turn one
 * word into the other ("nmae" to "name" is 1: swap "m" and "a").
 */
const editDistance = (a: string, b: string): number => {
  // costs[i][j] is the distance between the first i letters of a and the first j letters of b.
  const costs = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)))
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const swap = a[i - 1] === b[j - 1] ? 0 : 1
      costs[i][j] = Math.min(costs[i - 1][j] + 1, costs[i][j - 1] + 1, costs[i - 1][j - 1] + swap)
      const twoSwapped = i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]
      if (twoSwapped) costs[i][j] = Math.min(costs[i][j], costs[i - 2][j - 2] + 1)
    }
  }
  return costs[a.length][b.length]
}

// ---------------------------------------------------------------------------
// oneOf: a value that may have one of a few shapes
// ---------------------------------------------------------------------------

/**
 * A value that should have one of a few shapes. When the shapes are told apart by a field with
 * one set value (a scene's "kind"), that field picks the shape, and only its mistakes are told.
 * Otherwise the value is fine if any shape fits, and the mistakes told are the closest shape's.
 */
const oneOfProblems = (value: unknown, shapes: JsonSchema[], path: JsonPath, root: JsonSchema): string[] => {
  const resolved = shapes.map((shape) => (shape.$ref ? resolveRef(shape.$ref, root) : shape))
  const tag = tagField(resolved)
  if (tag && isObject(value)) {
    const values = resolved.map((shape) => shape.properties![tag].const)
    const where = placeName(path)
    if (!Object.hasOwn(value, tag)) return [`${where}: it needs "${tag}": one of ${values.map(shown).join(', ')}.`]
    const picked = resolved.find((shape) => shape.properties![tag].const === value[tag])
    if (!picked) return [`${placeName([...path, tag])}: it’s ${shown(value[tag])}, but it should be one of ${values.map(shown).join(', ')}.`]
    return problemsAt(value, picked, path, root)
  }
  const each = resolved.map((shape) => problemsAt(value, shape, path, root))
  if (each.some((problems) => problems.length === 0)) return []
  return each.reduce((closest, problems) => (problems.length < closest.length ? problems : closest))
}

/** The field every shape gives one set value (`const`), like "kind", or undefined if there's none. */
const tagField = (shapes: JsonSchema[]): string | undefined => {
  const first = Object.entries(shapes[0]?.properties ?? {})
  return first.map(([key]) => key).find((key) => shapes.every((shape) => shape.properties?.[key]?.const !== undefined))
}

// ---------------------------------------------------------------------------
// Words for places, kinds and values
// ---------------------------------------------------------------------------

/** "at scenes.inn.lines[2]", or "at the top" for the whole file. */
const placeName = (path: JsonPath): string => {
  if (path.length === 0) return 'at the top'
  const joined = path.map((key, index) => (typeof key === 'number' ? `[${key}]` : index === 0 ? key : `.${key}`)).join('')
  return `at ${joined}`
}

/** The types a schema allows, as a list (none: any type). */
const typesOf = (schema: JsonSchema): JsonType[] => {
  if (schema.type === undefined) return []
  return Array.isArray(schema.type) ? schema.type : [schema.type]
}

/** True when the value is of this JSON type. ("integer" is a whole number; null, a list and an object are told apart.) */
const isOfType = (value: unknown, type: JsonType): boolean => {
  if (type === 'null') return value === null
  if (type === 'array') return Array.isArray(value)
  if (type === 'object') return isObject(value)
  if (type === 'integer') return Number.isInteger(value)
  return typeof value === type
}

/** True for a plain JSON object { ... } (not null, not a list). */
const isObject = (value: unknown): value is Record<string, unknown> => {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** A type in plain words, for "it should be ...". */
const typeWords = (type: JsonType): string => {
  const words: Record<JsonType, string> = {
    object: 'an object { ... }',
    array: 'a list [ ... ]',
    string: 'text',
    number: 'a number',
    integer: 'a whole number',
    boolean: 'true or false',
    null: 'null',
  }
  return words[type]
}

/** A value in plain words, for "but it's ...", like `"yes" (text)` or `3 (a number)`. */
const valueWords = (value: unknown): string => {
  if (Array.isArray(value)) return 'a list [ ... ]'
  if (isObject(value)) return 'an object { ... }'
  if (value === null) return 'null'
  if (typeof value === 'string') return `${shown(value)} (text)`
  if (typeof value === 'number') return `${value} (a number)`
  return String(value)
}

/** A value as it's written in JSON, like "left" (with quotes) or 3. */
const shown = (value: unknown): string => JSON.stringify(value) ?? String(value)
