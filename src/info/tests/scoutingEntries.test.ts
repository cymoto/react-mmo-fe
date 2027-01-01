/**
 * The Info tab's scouting parties section (n): the formula in plain words, with the numbers from
 * src/config/scoutingParties.ts and expeditions.json, so changing a number changes the text.
 */
import { describe, expect, it } from 'vitest'
import { wholeMinutesIn } from '../../core/timeUnits'
import * as SCOUTING from '../../config/scoutingParties'
import { EXPEDITION_KIND } from '../../quests/kinds/questKinds'
import { infoSections } from '../encyclopedia'
import { scoutingEntries } from '../scoutingEntries'

const text = (): string => scoutingEntries().flatMap((entry) => [entry.name, ...entry.facts]).join(' | ')
const percent = (share: number): string => `${Math.round(share * 100)}%`

describe('scouting entries', () => {
  it('is a section of the Info tab for everyone, right after the expeditions', () => {
    const ids = infoSections().map((section) => section.id)
    expect(ids.indexOf('scouting')).toBe(ids.indexOf('expeditions') + 1)
  })

  it('says who can go, how many parties, and how long they’re away', () => {
    const words = text()
    expect(words).toContain(`${SCOUTING.SCOUTING_PARTY_MIN} to ${SCOUTING.SCOUTING_PARTY_MAX} heroes`)
    expect(words).toContain(`${SCOUTING.SCOUTING_PARTIES_AT_ONCE} parties`)
    expect(words).toContain(`${wholeMinutesIn(SCOUTING.SCOUTING_MS_PER_STOP)} minutes for each stop`)
    expect(words).toContain('never your own character')
  })

  it('gives the power, the power needed and the chance with their numbers', () => {
    const words = text()
    expect(words).toContain(`level × ${SCOUTING.POWER_PER_LEVEL}`)
    expect(words).toContain(`${SCOUTING.POWER_NEEDED_PER_CR_STOP} × the challenge rating × the stops`)
    expect(words).toContain(`Low ${EXPEDITION_KIND.risks.low.challengeRating}`)
    expect(words).toContain(`${SCOUTING.POWER_SHARE_OF_CHANCE} × the party’s power ÷ the power needed`)
    expect(words).toContain(`never below ${percent(SCOUTING.SCOUTING_CHANCE_MIN)} or above ${percent(SCOUTING.SCOUTING_CHANCE_MAX)}`)
  })

  it('gives “enough” of each supply, and the bonus for sending it', () => {
    const words = text()
    expect(words).toContain(`${SCOUTING.ARROWS_PER_STOP_PER_ARCHER} arrows`)
    expect(words).toContain(`${SCOUTING.GUNPOWDER_PER_STOP_PER_MORTAR} for a mortar`)
    expect(words).toContain(`${percent(SCOUTING.SUPPLY_BONUS_PER_KIND)}`)
  })

  it('gives what each outcome brings home', () => {
    const words = text()
    expect(words).toContain(`${percent(SCOUTING.SUCCESS_HAUL_SHARE)} of the card’s haul`)
    expect(words).toContain(`${Math.round(SCOUTING.CLOSE_CALL_MARGIN * 100)} points`)
    expect(words).toContain(`${percent(SCOUTING.CLOSE_CALL_HAUL_SHARE)} of the haul`)
    expect(words).toContain(`worn out for ${wholeMinutesIn(SCOUTING.SCOUTING_WORN_OUT_MS)} minutes`)
  })
})
