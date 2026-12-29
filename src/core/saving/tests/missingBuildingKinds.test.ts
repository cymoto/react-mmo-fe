/**
 * The hospital and the community center were added without a new save version:
 * a save from before them has no count for them in its villages, which must read
 * as 0 of each (not as a missing number that breaks the sums).
 */
import { describe, expect, it } from 'vitest'
import { readSave, writeSave } from '../saveFormat'
import { stringifyWithBigInts } from '../bigintJson'
import { createNewGame } from '../../gameState'

/** The building counts from before the hospital and community center. */
const oldBuildings = () => ({ copperMine: 3, alchemist: 0, fletcher: 1, mageOutpost: 0, temple: 2, garrison: 1, stable: 0 })

/** A save whose every village was written before the two new buildings existed. */
function saveFromBeforeHospitals(): string {
  const data = JSON.parse(writeSave(createNewGame(1000)))
  data.map.villages = data.map.villages.map((village: object) => ({ ...village, buildings: oldBuildings() }))
  return stringifyWithBigInts(data)
}

describe('building counts saved before a kind of building was added', () => {
  it('reads every missing kind as 0 and keeps the counts that were there', () => {
    const read = readSave(saveFromBeforeHospitals())!
    for (const village of read.map.villages) {
      expect(village.buildings).toEqual({ ...oldBuildings(), hospital: 0, communityCenter: 0 })
    }
  })

  it('keeps the same save version', () => {
    expect(readSave(saveFromBeforeHospitals())?.version).toBe(createNewGame(1000).version)
  })
})
