/**
 * The starter files in data/templates/: one event, site, shared choice or location each, ready to
 * copy into events.json or pieces.json. Each is checked as if it had been pasted in beside the
 * real content, so a starter always works as it is (the content report and `npm test` run this).
 *
 * Which list a starter goes in comes from its file's name: event*.json and expedition*.json go in
 * "events" in events.json, sharedChoice*.json in "rules" and location*.json in "locations" in pieces.json.
 */
import { fileNameOf } from '../../contentCheck/fileNames'
import { isFields } from '../kinds/jsonReader'
import { loadStory } from './loadStory'
import { storyLibraryProblems, type StoryKnownNames } from './storyCheck'

/** Where a starter goes: which file, and which list in it. */
interface TemplatePlace {
  file: 'events' | 'pieces'
  list: string
}

/** A starter's place, by the start of its file's name. */
const PLACES_BY_NAME: Record<string, TemplatePlace> = {
  event: { file: 'events', list: 'events' },
  expedition: { file: 'events', list: 'events' },
  sharedChoice: { file: 'pieces', list: 'rules' },
  location: { file: 'pieces', list: 'locations' },
}

/** The real files as loaded JSON. */
interface StoryFiles {
  events: unknown
  pieces: unknown
}

/** The place for a starter file's name, or undefined when its name starts with none of the known words. */
const placeOf = (fileName: string): TemplatePlace | undefined => {
  const start = Object.keys(PLACES_BY_NAME).find((word) => fileName.startsWith(word))
  return start === undefined ? undefined : PLACES_BY_NAME[start]
}

/** Every mistake the story check finds in these files (the file check and the whole-library check). */
const allProblems = (files: StoryFiles, known: StoryKnownNames): string[] => {
  const { library, problems } = loadStory(files.events, files.pieces)
  return [...problems, ...storyLibraryProblems(library, known)]
}

/** The real files with the starter added to the end of its list. */
const withTemplate = (files: StoryFiles, place: TemplatePlace, template: unknown): StoryFiles => {
  const file = isFields(files[place.file]) ? (files[place.file] as Record<string, unknown>) : {}
  const list = Array.isArray(file[place.list]) ? (file[place.list] as unknown[]) : []
  return { ...files, [place.file]: { ...file, [place.list]: [...list, template] } }
}

/**
 * Every mistake in the starters (each parsed JSON, by its path), as if pasted beside the real
 * files, named like 'templates/event.json: events.json, event "my_new_event": ...'. Mistakes the
 * real files have without any starter are left out (the real files' own check lists those).
 */
export const storyTemplateProblems = (templates: Record<string, unknown>, files: StoryFiles, known: StoryKnownNames): string[] => {
  const before = new Set(allProblems(files, known))
  return Object.entries(templates).flatMap(([path, template]) => {
    const name = `templates/${fileNameOf(path)}`
    const place = placeOf(fileNameOf(path))
    if (!place) return [`${name}: its name needs to start with ${Object.keys(PLACES_BY_NAME).join(', ')} (that says which list it goes in)`]
    return allProblems(withTemplate(files, place, template), known)
      .filter((problem) => !before.has(problem))
      .map((problem) => `${name}: ${problem}`)
  })
}
