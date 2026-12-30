/**
 * The Info screen's words are built from config numbers and data (percentages,
 * ranges, prices). A number that went wrong (a divide by 0, a missing field)
 * doesn't crash there: it quietly shows up as "NaN", "Infinity" or "undefined"
 * in a sentence. This test reads every word of every entry and fails on those.
 */
import { describe, expect, it } from 'vitest'
import { infoSections } from '../encyclopedia'
import type { InfoEntry } from '../infoEntry'

/** Words that only appear in text when a number or a field went wrong. */
const BROKEN_WORDS = /\bNaN\b|\bInfinity\b|\bundefined\b|\bnull\b|\[object /

/** Every entry of every section, grouped or not, as an admin sees them (the quest events too). */
const allEntries = (): InfoEntry[] => {
  return infoSections({ isAdmin: true }).flatMap((section) => [...section.entries, ...(section.groups ?? []).flatMap((group) => group.entries)])
}

describe('the Info screen words', () => {
  it('has entries to check', () => {
    expect(allEntries().length).toBeGreaterThan(0)
  })

  it('never shows NaN, Infinity, undefined, null or [object ...] in a name or fact', () => {
    for (const entry of allEntries()) {
      for (const text of [entry.name, ...entry.facts]) expect(text, `in "${entry.id}"`).not.toMatch(BROKEN_WORDS)
    }
  })

  it('never shows them in a group heading or the line under it either', () => {
    for (const group of infoSections({ isAdmin: true }).flatMap((section) => section.groups ?? [])) {
      for (const text of [group.title, group.intro ?? '']) expect(text, `in group "${group.id}"`).not.toMatch(BROKEN_WORDS)
    }
  })
})
