/**
 * A small made-up story library for the aid quest tests: two events an aid quest can
 * meet, and one for a boss only, which it never may.
 */
import { makeTestEvent, makeTestLibrary } from '../../story/tests/testStory'

export const library = makeTestLibrary({
  events: [
    makeTestEvent({ id: 'well', title: 'A well' }),
    makeTestEvent({ id: 'cart', title: 'A broken cart' }),
    makeTestEvent({ id: 'herald', title: 'The herald', bosses: ['the Bone Abbot'], weight: 50 }),
  ],
})
