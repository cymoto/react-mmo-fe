/**
 * The game's story content, loaded and checked once when the game starts.
 * Rules use STORY; tests can build their own small library instead.
 */
import eventsFile from '../../content/events.json'
import piecesFile from '../../content/pieces.json'
import { loadStory } from './loadStory'

const loaded = loadStory(eventsFile, piecesFile)

/** Every event, location and shared choice that passed the checks. */
export const STORY = loaded.library

/** Anything wrong with the content files. The loader's test makes sure this stays empty. */
export const STORY_PROBLEMS = loaded.problems
