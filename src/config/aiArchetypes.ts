/**
 * AI archetypes: named, reusable bundles that say how an enemy behaves in a
 * grid battle, so a new enemy just picks one instead of working out AI tags.
 *
 * Every archetype is built from three plain parts:
 * - how it moves (MOVEMENT_STYLES): Steady, Mobile, Guards, Keeps Distance, Charges,
 * - who it goes after (TARGET_STYLES): Nearest, Weak, Wounded, Casters, Biggest Group, or it heals allies,
 * - how many it hits (HIT_STYLES): Single Target or Area.
 * Its name is just its parts in a row, like "Mobile, Attacks Weak, Single Target".
 *
 * What it means for the AI: each part brings the AI tags (see
 * src/battle/ai/tags.ts) that make the enemy act that way. Some parts also
 * need something in the enemy's stats to work, and say so in their
 * `meaning` (Mobile needs a big move or wings, Area needs an ability that
 * hits a group, Heals Allies needs the Heal miracle). The tests in
 * src/config/tests/aiArchetypes.test.ts check every enemy for that.
 *
 * An enemy can still add extra tags on top, like 'coward' (runs when badly
 * hurt), 'sentry' (waits until someone comes near) or 'vulnerable'
 * (guardians protect it). Use behaves() in its stat block (see enemies.ts).
 *
 * Saved battles keep the tags on each enemy, so changing an archetype here
 * changes new battles, not one already under way.
 */
import type { AiTag } from '../battle/ai/tags'

/** One part of an archetype: its name, what it does in plain words, and the AI tags it brings. */
export interface ArchetypePart {
  label: string
  meaning: string
  tags: AiTag[]
}

export type MovementStyle = 'steady' | 'mobile' | 'guards' | 'keepsDistance' | 'charges'
export type TargetStyle = 'nearest' | 'weak' | 'wounded' | 'casters' | 'biggestGroup' | 'heals'
export type HitStyle = 'single' | 'area'

/**
 * A Mobile enemy moves at least this many tiles a turn, or flies. Only the
 * tests check it, so a slow enemy can't be called Mobile by mistake. 4 is a guess.
 */
export const MOBILE_MIN_MOVE = 4

/** How an enemy moves. */
export const MOVEMENT_STYLES: Record<MovementStyle, ArchetypePart> = {
  steady: {
    label: 'Steady',
    meaning: 'Walks the shortest way to its target and hits it. One that hits from 2 or more tiles away stops as soon as it has a shot.',
    tags: [],
  },
  mobile: {
    label: 'Mobile',
    meaning: `Walks like Steady, but covers the field fast: it needs a move of ${MOBILE_MIN_MOVE} or more, or wings (flies), so it can reach the hero it picked from far away.`,
    tags: [],
  },
  guards: {
    label: 'Guards',
    meaning: 'Holds a narrow gap, or stands between the heroes and its frail or ranged allies. With nobody left to guard, it attacks.',
    tags: ['guardian'],
  },
  keepsDistance: {
    label: 'Keeps Distance',
    meaning: 'Shoots from range and backs away when a hero gets right next to it.',
    tags: ['skirmisher'],
  },
  charges: {
    label: 'Charges',
    meaning: 'Rolls right up next to its target every turn, even with a weapon that could hit from far away.',
    tags: ['charger'],
  },
}

/** Who an enemy goes after. (Any enemy goes for a convoy's cart first; see src/battle/ai/targeting/targeting.ts.) */
export const TARGET_STYLES: Record<TargetStyle, ArchetypePart> = {
  nearest: { label: 'Attacks Nearest', meaning: 'Goes for the nearest hero it can reach.', tags: [] },
  weak: { label: 'Attacks Weak', meaning: 'Goes for the hero easiest to kill: the least HP left and the least Toughness and armor.', tags: ['hunter'] },
  wounded: { label: 'Attacks Wounded', meaning: 'Goes for the hero with the least HP left, even one in heavy armor.', tags: ['assassin'] },
  casters: { label: 'Attacks Casters', meaning: 'Goes for the hero with the strongest spells and miracles.', tags: ['mage_hunter'] },
  biggestGroup: {
    label: 'Attacks Biggest Group',
    meaning: 'Goes for the hero standing with the most other heroes around them. With the flame breath, it walks to where its breath catches the most.',
    tags: ['crowd_hunter'],
  },
  heals: {
    label: 'Heals Allies',
    meaning: 'Heals its most hurt ally when one is badly hurt (it needs the Heal miracle). Otherwise it goes for the nearest hero.',
    tags: [],
  },
}

/** How many heroes one of its attacks hurts. */
export const HIT_STYLES: Record<HitStyle, ArchetypePart> = {
  single: { label: 'Single Target', meaning: 'Each attack hurts one hero.', tags: [] },
  area: {
    label: 'Area',
    meaning: 'Its attack also hurts heroes around the one it hits. It needs an ability that does that: a splash, a blast or the flame breath.',
    tags: [],
  },
}

/** An archetype: its three parts, and a sentence about the kind of enemy it fits. */
export interface AiArchetype {
  movement: MovementStyle
  target: TargetStyle
  hits: HitStyle
  description: string
}

/** Every archetype. To add one, add a line here and pick it in an enemy's stat block with behaves(). */
export const AI_ARCHETYPES = {
  brawler: { movement: 'steady', target: 'nearest', hits: 'single', description: 'A plain fighter: walks up to the nearest hero and hits them.' },
  bomber: { movement: 'steady', target: 'nearest', hits: 'area', description: 'Walks up to the nearest hero and blows up, hurting everyone around.' },
  rider: { movement: 'mobile', target: 'nearest', hits: 'single', description: 'A fast rider that runs down the nearest hero.' },
  raider: { movement: 'mobile', target: 'weak', hits: 'single', description: 'Fast or flying, it swoops past tough heroes onto the easiest kill.' },
  stalker: { movement: 'mobile', target: 'wounded', hits: 'single', description: 'A quick biter that finishes off the most wounded hero.' },
  guard: { movement: 'guards', target: 'nearest', hits: 'single', description: 'A tank that shields its frail and ranged allies.' },
  shooter: { movement: 'keepsDistance', target: 'nearest', hits: 'single', description: 'Shoots or casts from range and keeps out of melee.' },
  lobber: { movement: 'keepsDistance', target: 'nearest', hits: 'area', description: 'Throws things from range that hurt the heroes around the one it hits.' },
  mageHunter: { movement: 'steady', target: 'casters', hits: 'single', description: 'Goes after the heroes’ spellcasters and healers.' },
  healer: { movement: 'steady', target: 'heals', hits: 'single', description: 'Keeps its allies standing with Heal, and fights weakly otherwise.' },
  charger: { movement: 'charges', target: 'nearest', hits: 'single', description: 'A war machine that always rolls in close.' },
  dragon: { movement: 'steady', target: 'biggestGroup', hits: 'area', description: 'Goes for the biggest group of heroes and burns them all at once.' },
} satisfies Record<string, AiArchetype>

/** One of the archetypes above, like 'raider'. */
export type AiArchetypeId = keyof typeof AI_ARCHETYPES

/** Every archetype id, in the order listed. */
export const AI_ARCHETYPE_IDS = Object.keys(AI_ARCHETYPES) as AiArchetypeId[]

/** True if the text is a real archetype id. A saved battle is plain data, so the popup checks before naming one. */
export const isArchetypeId = (id: string): id is AiArchetypeId => {
  return id in AI_ARCHETYPES
}

/** The archetype's parts in a row: "Mobile, Attacks Weak, Single Target". */
export const archetypeName = (id: AiArchetypeId): string => {
  return partsOf(id)
    .map((part) => part.label)
    .join(', ')
}

/**
 * The AI tags an enemy of this archetype gets: its parts' tags, then any
 * extras (like 'coward'), each once. With none at all it's ['brute'], the
 * plain charge at the nearest hero.
 */
export const archetypeTags = (id: AiArchetypeId, extraTags: AiTag[] = []): AiTag[] => {
  const tags = [...new Set([...partsOf(id).flatMap((part) => part.tags), ...extraTags])]
  return tags.length > 0 ? tags : ['brute']
}

/**
 * For an enemy's stat block: its archetype and the AI tags that go with it,
 * like `...behaves('raider', ['coward'])` for the chaos siren.
 */
export const behaves = (archetype: AiArchetypeId, extraTags: AiTag[] = []): { archetype: AiArchetypeId; tags: AiTag[] } => {
  return { archetype, tags: archetypeTags(archetype, extraTags) }
}

/** The archetype's three parts: how it moves, who it goes after, how many it hits. */
const partsOf = (id: AiArchetypeId): ArchetypePart[] => {
  const archetype: AiArchetype = AI_ARCHETYPES[id]
  return [MOVEMENT_STYLES[archetype.movement], TARGET_STYLES[archetype.target], HIT_STYLES[archetype.hits]]
}
