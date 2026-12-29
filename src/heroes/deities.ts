/**
 * Deities: the gods an adventurer can follow, picked at the temple.
 * Miracles are learned at the temple with Faith (see spellbook.ts), not given by a deity.
 *
 * PLACEHOLDERS: n is still thinking up the real deities. These two only
 * exist so the temple's "pick a deity" part can be built and played.
 * Swap them for the real ones by editing DEITIES; nothing else needs to change.
 */

export type DeityId = 'sun' | 'moon'

export interface DeityInfo {
  name: string
  /** One line about the deity, shown at the temple. */
  about: string
}

export const DEITIES: Record<DeityId, DeityInfo> = {
  sun: { name: 'Sun god (placeholder)', about: 'Stand-in until the real deities are written.' },
  moon: { name: 'Moon goddess (placeholder)', about: 'Stand-in until the real deities are written.' },
}

/** Every deity, in the order the temple lists them. */
export const DEITY_IDS = Object.keys(DEITIES) as DeityId[]

/** True if the text is the id of a real deity. Actions come in as plain data, so the rules check. */
export const isDeityId = (id: string): id is DeityId => {
  return id in DEITIES
}
