/**
 * The quest data check: looks over unique heroes' quests as written (the files in data/) and
 * lists every mistake in plain words, naming the quest and the scene, like
 *   Quest "noelani-1", scene "climb": it leads to "fihgt", which isn’t one of the quest’s scenes.
 *
 * The content report (src/contentCheck/contentReport.ts) runs it over every real quest, so
 * `npm test` and `npm run check-content` list these
 * messages until the story data is fixed. It finds:
 * - a start scene, a `next` or a choice (or a checked choice's fail way) that points at a scene the quest doesn't have,
 * - a scene nothing leads to, and a scene with no way out to the end (it only loops back),
 * - an empty dialogue, an empty line, a choice with no words, an empty choices list,
 * - a speaker nobody knows, a portrait side that isn't left or right,
 * - an event with no title or text, or a picture that isn't in public/art/events/,
 * - a battle with no enemies, or an enemy kind that isn't in src/config/enemies.ts,
 * - a hero that isn't in src/config/uniqueHeroes.ts, a cast portrait file that isn't there,
 * - in each hero's chain: a missing step (a gap), two quests on one step, a hero with no quests.
 *
 * Plain functions: what counts as a real hero, enemy, picture or file is handed in (KnownNames),
 * so the test can look at the real folders and these rules stay free of files and React.
 */
import { STAT_INFO } from '../../heroes/stats'
import { didYouMean } from '../../contentCheck/wordHints'
import { nextScenesOf } from './questScenes'
import type { DialogueLine, Scene, SceneChoice, SceneId, UniqueQuest } from './questTypes'

/** What a quest may name: the unique heroes, and ways to ask whether an enemy kind, event picture or public/ file is real. */
export interface KnownNames {
  heroIds: readonly string[]
  isEnemyKind: (kind: string) => boolean
  /** True for a picture name in public/art/events/, like "rockslide". */
  hasEventImage: (name: string) => boolean
  /** True for a site path to a file under public/, like "/art/portraits/bob.png". */
  hasPublicFile: (path: string) => boolean
}

/** The two speakers every quest has: no name at all, and your own character. */
const BUILT_IN_SPEAKERS = ['narrator', 'you']

/** The sides a portrait can stand on. */
const SIDES = ['left', 'right']

// ---------------------------------------------------------------------------
// One quest
// ---------------------------------------------------------------------------

/** Every mistake in one quest, in plain words (none: an empty list). */
export const questProblems = (quest: UniqueQuest, known: KnownNames): string[] => {
  const problems = questWideProblems(quest, known)
  for (const [sceneId, scene] of Object.entries(quest.scenes)) {
    const where = `Quest "${quest.id}", scene "${sceneId}"`
    for (const problem of sceneProblems(quest, scene, known)) problems.push(`${where}: ${problem}`)
  }
  // Which scenes can be played, and which can reach the end, only make sense from a real start.
  if (Object.hasOwn(quest.scenes, quest.start)) problems.push(...flowProblems(quest))
  return problems
}

/** Mistakes about the quest as a whole: its hero, its start scene and its cast's portraits. */
const questWideProblems = (quest: UniqueQuest, known: KnownNames): string[] => {
  const problems: string[] = []
  const where = `Quest "${quest.id}"`
  if (!known.heroIds.includes(quest.heroId)) problems.push(`${where}: its hero "${quest.heroId}"${didYouMean(quest.heroId, known.heroIds)} isn’t in src/config/uniqueHeroes.ts (allowed: ${known.heroIds.join(', ')}).`)
  if (!Object.hasOwn(quest.scenes, quest.start)) problems.push(`${where}: its start scene "${quest.start}"${didYouMean(quest.start, sceneIds(quest))} isn’t one of its scenes (${sceneIds(quest).join(', ')}).`)
  for (const [key, member] of Object.entries(quest.cast ?? {})) {
    if ('portrait' in member && member.portrait && !known.hasPublicFile(member.portrait)) {
      problems.push(`${where}: cast member "${key}"’s portrait "${member.portrait}" isn’t in public/.`)
    }
  }
  return problems
}

/** Mistakes inside one scene (without its quest and scene name in front). */
const sceneProblems = (quest: UniqueQuest, scene: Scene, known: KnownNames): string[] => {
  const problems = brokenLinks(quest, scene)
  if (scene.kind === 'dialogue') problems.push(...dialogueProblems(quest, scene.lines, known))
  if (scene.kind === 'event') problems.push(...eventProblems(scene.title, scene.text, scene.image, known))
  if (scene.kind === 'battle') problems.push(...battleProblems(scene.enemies, known))
  if (scene.kind !== 'battle' && scene.choices) problems.push(...choiceProblems(scene.choices))
  return problems
}

/** Each `next` or choice that points at a scene the quest doesn't have. */
const brokenLinks = (quest: UniqueQuest, scene: Scene): string[] => {
  const isMissing = (next: SceneId | null): next is SceneId => next !== null && !Object.hasOwn(quest.scenes, next)
  const missing = (next: SceneId): string => `"${next}"${didYouMean(next, sceneIds(quest))}`
  const notAScene = `, which isn’t one of the quest’s scenes (${sceneIds(quest).join(', ')}).`
  if (scene.kind !== 'battle' && scene.choices && scene.choices.length > 0) {
    return scene.choices.flatMap((choice, index) => {
      const problems: string[] = []
      const name = `choice ${index + 1} ("${choice.label}")`
      if (isMissing(choice.next)) problems.push(`${name} leads to ${missing(choice.next)}${notAScene}`)
      const failNext = choice.check?.fail.next ?? null
      if (isMissing(failNext)) problems.push(`${name} leads to ${missing(failNext)} when its ${STAT_INFO[choice.check!.stat].label} check fails${notAScene}`)
      return problems
    })
  }
  return nextScenesOf(scene).filter(isMissing).map((next) => `it leads to ${missing(next)}${notAScene}`)
}

/** Every scene id the quest has, for a message about one it doesn't have. */
const sceneIds = (quest: UniqueQuest): string[] => Object.keys(quest.scenes)

/** A dialogue with no lines, a line with no words, a speaker nobody knows, or a side that isn't left or right. */
const dialogueProblems = (quest: UniqueQuest, lines: DialogueLine[], known: KnownNames): string[] => {
  if (lines.length === 0) return ['it has no lines.']
  const speakers = knownSpeakers(quest, known)
  return lines.flatMap((line, index) => {
    const problems: string[] = []
    const number = `line ${index + 1}`
    if (!line.text?.trim()) problems.push(`${number} has no words.`)
    if (!speakers.includes(line.speaker)) problems.push(`${number}’s speaker "${line.speaker}"${didYouMean(line.speaker, speakers)} isn’t known. ${whoCanSpeak(quest, known)}`)
    if (line.side !== undefined && !SIDES.includes(line.side)) problems.push(`${number}’s side "${line.side}" isn’t left or right.`)
    return problems
  })
}

/** Everyone who can speak in this quest: the narrator, you, every unique hero, and its cast. */
const knownSpeakers = (quest: UniqueQuest, known: KnownNames): string[] => {
  return [...BUILT_IN_SPEAKERS, ...known.heroIds, ...Object.keys(quest.cast ?? {})]
}

/** The sentence that says who may speak, for an unknown speaker's message. */
const whoCanSpeak = (quest: UniqueQuest, known: KnownNames): string => {
  const cast = Object.keys(quest.cast ?? {})
  const castPart = cast.length > 0 ? ` or someone in the quest’s cast (${cast.join(', ')})` : ' (or add them to the quest’s cast)'
  return `Use narrator, you, a unique hero (${known.heroIds.join(', ')})${castPart}.`
}

/** An event with no title, no story, or a picture that isn't there. */
const eventProblems = (title: string, text: string[], image: string | undefined, known: KnownNames): string[] => {
  const problems: string[] = []
  if (!title?.trim()) problems.push('the event has no title.')
  if (!text || text.length === 0 || text.every((paragraph) => !paragraph.trim())) problems.push('the event has no story text.')
  if (image !== undefined && !known.hasEventImage(image)) problems.push(`the picture "${image}" isn’t in public/art/events/.`)
  return problems
}

/** A battle with nobody to fight, or an enemy kind the game doesn't have. */
const battleProblems = (enemies: { kind: string }[], known: KnownNames): string[] => {
  if (enemies.length === 0) return ['the battle has no enemies.']
  return enemies.flatMap((enemy, index) => (known.isEnemyKind(enemy.kind) ? [] : [`enemy ${index + 1}’s kind "${enemy.kind}" isn’t in src/config/enemies.ts.`]))
}

/** An empty choices list, or a choice with no words on its button. */
const choiceProblems = (choices: SceneChoice[]): string[] => {
  if (choices.length === 0) return ['its choices list is empty. Add a choice, or take out "choices" and use "next".']
  return choices.flatMap((choice, index) => (choice.label?.trim() ? [] : [`choice ${index + 1} has no words on its button.`]))
}

// ---------------------------------------------------------------------------
// The story's flow: what can be played, and what can reach the end
// ---------------------------------------------------------------------------

/** Scenes nothing leads to, and scenes with no way out to the end. */
const flowProblems = (quest: UniqueQuest): string[] => {
  const reachable = scenesReachableFrom(quest, quest.start)
  return Object.keys(quest.scenes).flatMap((sceneId) => {
    const where = `Quest "${quest.id}", scene "${sceneId}"`
    if (!reachable.has(sceneId)) return [`${where}: nothing leads to it, so it can never be played.`]
    if (!canReachTheEnd(quest, sceneId)) return [`${where}: there’s no way out of it to the end of the quest (it only loops back).`]
    return []
  })
}

/** Every scene that can be reached from this one (itself included), following every next and choice. */
const scenesReachableFrom = (quest: UniqueQuest, from: SceneId): Set<SceneId> => {
  const seen = new Set<SceneId>()
  const toVisit = [from]
  while (toVisit.length > 0) {
    const id = toVisit.pop()!
    if (seen.has(id) || !Object.hasOwn(quest.scenes, id)) continue
    seen.add(id)
    for (const next of nextScenesOf(quest.scenes[id])) if (next !== null) toVisit.push(next)
  }
  return seen
}

/** True when some way on from this scene ends the quest (reaches a `next: null`). */
const canReachTheEnd = (quest: UniqueQuest, from: SceneId): boolean => {
  return [...scenesReachableFrom(quest, from)].some((id) => nextScenesOf(quest.scenes[id]).includes(null))
}

// ---------------------------------------------------------------------------
// Each hero's chain
// ---------------------------------------------------------------------------

/** Mistakes in the heroes' chains: steps that aren't whole numbers, gaps, two quests on one step, and heroes with no quests. */
export const chainProblems = (quests: readonly UniqueQuest[], heroIds: readonly string[]): string[] => {
  const problems: string[] = []
  for (const quest of quests) {
    if (!Number.isInteger(quest.step) || quest.step < 1) problems.push(`Quest "${quest.id}": its step ${quest.step} isn’t a whole number from 1 up.`)
  }
  for (const heroId of heroIds) problems.push(...heroChainProblems(heroId, quests.filter((quest) => quest.heroId === heroId)))
  return problems
}

/** One hero's chain: no quests at all, two on one step, or a step missing between 1 and the last. */
const heroChainProblems = (heroId: string, quests: readonly UniqueQuest[]): string[] => {
  if (quests.length === 0) return [`Hero "${heroId}" has no quests in src/uniqueHeroes/quests/data/, so they can never join.`]
  const problems: string[] = []
  const byStep = new Map<number, string>()
  for (const quest of quests) {
    const other = byStep.get(quest.step)
    if (other !== undefined) problems.push(`Hero "${heroId}": quests "${other}" and "${quest.id}" both have step ${quest.step}.`)
    else byStep.set(quest.step, quest.id)
  }
  const steps = [...byStep.keys()].sort((a, b) => a - b)
  const last = steps[steps.length - 1]
  for (let step = 1; step <= last; step++) {
    if (!byStep.has(step)) problems.push(`Hero "${heroId}": no quest has step ${step} (the steps are ${steps.join(', ')}). Add one, or number them 1, 2, 3... with no gaps.`)
  }
  return problems
}

// ---------------------------------------------------------------------------
// The whole book
// ---------------------------------------------------------------------------

/** Every mistake in a whole book of quests: each hero's chain, then each quest. */
export const bookProblems = (book: Record<string, UniqueQuest>, known: KnownNames): string[] => {
  const quests = Object.values(book)
  return [...chainProblems(quests, known.heroIds), ...quests.flatMap((quest) => questProblems(quest, known))]
}
