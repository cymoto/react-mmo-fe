/**
 * The JSON Schemas in data/schemas/ make editors (VS Code, JetBrains) autocomplete events.json
 * and pieces.json, explain each field when you hover it, and underline typos. They're written
 * by hand, so this test keeps them in step with the code: every effect, condition, event field
 * and choice field the game reads must be in the schema, with the same fields.
 * (A new kind of effect or condition fails here until it's added to events.schema.json.)
 */
import { describe, expect, it } from 'vitest'
import eventsSchema from '../data/schemas/events.schema.json'
import piecesSchema from '../data/schemas/pieces.schema.json'
import eventsFile from '../data/events.json'
import piecesFile from '../data/pieces.json'
import { EFFECTS } from '../effects'
import { CONDITION_NAMES } from '../conditions'
import { CHOICE_FIELDS, EVENT_FIELDS } from '../shapeCheck'

/** The schema's definitions, by name. */
const definitions = eventsSchema.definitions as Record<string, { properties?: Record<string, unknown>; anyOf?: { $ref: string }[] }>

/** The fields a definition lists, sorted. */
const fieldsOf = (name: string): string[] => {
  return Object.keys(definitions[name]?.properties ?? {}).sort()
}

describe('the story JSON Schemas', () => {
  it('list every kind of effect, with exactly the fields it reads', () => {
    for (const [name, effect] of Object.entries(EFFECTS)) {
      expect(fieldsOf(`effect_${name}`), `effect "${name}" in events.schema.json`).toEqual([name, ...effect.fields].sort())
    }
    expect(definitions.effect.anyOf?.map((option) => option.$ref)).toEqual(Object.keys(EFFECTS).map((name) => `#/definitions/effect_${name}`))
  })

  it('list every kind of condition', () => {
    expect(definitions.condition.anyOf?.map((option) => option.$ref)).toEqual(CONDITION_NAMES.map((name) => `#/definitions/condition_${name}`))
  })

  it('list exactly the fields an event and a choice may have', () => {
    expect(fieldsOf('event')).toEqual([...EVENT_FIELDS].sort())
    expect(fieldsOf('choice')).toEqual([...CHOICE_FIELDS].sort())
  })

  it('are the schemas the data files point to', () => {
    expect(eventsFile.$schema).toBe('./schemas/events.schema.json')
    expect(piecesFile.$schema).toBe('./schemas/pieces.schema.json')
    expect(Object.keys(piecesFile).every((key) => key in piecesSchema.properties)).toBe(true)
  })
})
