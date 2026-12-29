import { describe, expect, it } from 'vitest'
import { BUILDING_KINDS } from '../../../map/resources'
import { buildingArt } from '../buildingArt'

/**
 * Every picture file in public/art/buildings/. import.meta.glob is a Vite feature that
 * lists the files matching a pattern (here we only use their names, not their contents).
 * The site serves public/ at its root, so '/art/buildings/x.svg' is '/public/art/buildings/x.svg'.
 */
const PICTURE_FILES = Object.keys(import.meta.glob('/public/art/buildings/*.svg'))

describe('buildingArt', () => {
  it('gives every kind of building a picture that is really there', () => {
    for (const kind of BUILDING_KINDS) {
      const path = buildingArt(kind)
      expect(path, kind).toMatch(/^\/art\/buildings\/.+\.svg$/)
      expect(PICTURE_FILES, kind).toContain(`/public${path}`)
    }
  })
})
