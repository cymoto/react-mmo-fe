/**
 * The JSON shape check (jsonShape.ts): a small JSON Schema reader that says, in plain words and
 * with the place in the file, what's wrong with a piece of JSON. Each test breaks one thing.
 */
import { describe, expect, it } from 'vitest'
import { shapeProblems, type JsonSchema } from '../jsonShape'

/** A small schema with a bit of everything the quest schema uses. */
const SCHEMA: JsonSchema = {
  type: 'object',
  required: ['name', 'pets'],
  additionalProperties: false,
  properties: {
    name: { type: 'string' },
    age: { type: 'integer', minimum: 1 },
    side: { enum: ['left', 'right'] },
    pets: { type: 'array', items: { $ref: '#/definitions/pet' } },
    nicknames: { type: 'object', additionalProperties: { type: ['string', 'null'] } },
  },
  definitions: {
    pet: {
      oneOf: [
        { type: 'object', required: ['kind', 'barks'], additionalProperties: false, properties: { kind: { const: 'dog' }, barks: { type: 'boolean' } } },
        { type: 'object', required: ['kind', 'lives'], additionalProperties: false, properties: { kind: { const: 'cat' }, lives: { type: 'number' } } },
      ],
    },
    friend: {
      oneOf: [
        { type: 'object', required: ['hero'], additionalProperties: false, properties: { hero: { type: 'string' } } },
        { type: 'object', required: ['name', 'face'], additionalProperties: false, properties: { name: { type: 'string' }, face: { type: ['string', 'null'] } } },
      ],
    },
  },
}

/** A schema whose whole shape is a friend, to test a oneOf with no "kind". */
const FRIEND_SCHEMA: JsonSchema = { $ref: '#/definitions/friend', definitions: SCHEMA.definitions }

const check = (value: unknown): string[] => shapeProblems(value, SCHEMA)

describe('shapeProblems', () => {
  it('finds nothing wrong with JSON of the right shape', () => {
    expect(check({ name: 'Ann', age: 3, side: 'left', pets: [{ kind: 'dog', barks: true }, { kind: 'cat', lives: 9 }], nicknames: { a: 'x', b: null } })).toEqual([])
  })

  it('names a field that’s missing', () => {
    expect(check({ pets: [] })).toEqual(['at the top: it needs "name".'])
  })

  it('names a field the schema doesn’t know, guesses the one meant and lists the ones it can have (once: not also as missing)', () => {
    expect(check({ pets: [], nmae: 'x' })).toEqual([
      'at the top: "nmae" isn’t a field here (did you mean "name"?). It can have: name, age, side, pets, nicknames.',
    ])
    expect(check({ name: 'Ann', pets: [], colour: 'red' })).toEqual(['at the top: "colour" isn’t a field here. It can have: name, age, side, pets, nicknames.'])
  })

  it('names the wrong kind of value and where it is', () => {
    expect(check({ name: 3, pets: [] })).toEqual(['at name: it should be text, but it’s 3 (a number).'])
    expect(check({ name: 'Ann', age: 1.5, pets: [] })).toEqual(['at age: it should be a whole number, but it’s 1.5 (a number).'])
    expect(check({ name: 'Ann', pets: {} })).toEqual(['at pets: it should be a list [ ... ], but it’s an object { ... }.'])
    expect(check({ name: 'Ann', pets: [], nicknames: { a: 4 } })).toEqual(['at nicknames.a: it should be text or null, but it’s 4 (a number).'])
    expect(check([])).toEqual(['at the top: it should be an object { ... }, but it’s a list [ ... ].'])
  })

  it('names a number below the least it may be', () => {
    expect(check({ name: 'Ann', age: 0, pets: [] })).toEqual(['at age: it should be at least 1, but it’s 0.'])
  })

  it('names a value that isn’t one of the choices', () => {
    expect(check({ name: 'Ann', side: 'middle', pets: [] })).toEqual(['at side: it’s "middle", but it should be one of "left", "right".'])
  })

  it('picks the shape of a oneOf by its "kind", and says what kinds there are', () => {
    expect(check({ name: 'Ann', pets: [{ kind: 'dog', barks: 'yes' }] })).toEqual(['at pets[0].barks: it should be true or false, but it’s "yes" (text).'])
    expect(check({ name: 'Ann', pets: [{ kind: 'dgo' }] })).toEqual(['at pets[0].kind: it’s "dgo", but it should be one of "dog", "cat".'])
    expect(check({ name: 'Ann', pets: [{ barks: true }] })).toEqual(['at pets[0]: it needs "kind": one of "dog", "cat".'])
  })

  it('picks the closest shape of a oneOf with no "kind"', () => {
    expect(shapeProblems({ hero: 'noelani' }, FRIEND_SCHEMA)).toEqual([])
    expect(shapeProblems({ name: 'Bob', face: null }, FRIEND_SCHEMA)).toEqual([])
    expect(shapeProblems({ name: 'Bob' }, FRIEND_SCHEMA)).toEqual(['at the top: it needs "face".'])
  })
})
