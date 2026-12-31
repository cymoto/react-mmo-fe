/**
 * Who goes on the next quest (see QuestScreen.tsx): your own character, who always goes,
 * and a button per adventurer to pick up to MAX_PARTY of the others. The picks are
 * screen state kept by the quest board; the rules only hear about them when Start is pressed.
 */
import type { Adventurer } from '../../heroes/adventurers'
import { MAX_PARTY } from '../../quests/questRun'
import { classNames } from '../shared/classNames'
import { HeroPortrait } from '../shared/HeroPortrait'
import { PlayerHeroTag } from '../shared/PlayerHeroTag'
import { togglePick } from './partyPicks'
import type { PartyPicks } from './usePartyPicks'

/**
 * Everyone who could go, as both boards (quests and expeditions) show it: your own character on their own,
 * then the picker for the others (or a hint to hire some, when there are none).
 */
export const WhoGoes = ({ picks }: { picks: PartyPicks }) => {
  const { you, others, party, whyNot, setPicked } = picks
  return (
    <>
      {you && <AlwaysGoing you={you} />}
      {others.length === 0 ? (
        <p className="shop-detail">Hire adventurers at the inn to take more along.</p>
      ) : (
        <PartyPicker adventurers={others} party={party} whyNot={whyNot} onChange={setPicked} plusYou={you !== undefined} />
      )}
    </>
  )
}

/** Your own character, who goes on every quest and expedition: shown pressed in, and it can't be taken out. */
export const AlwaysGoing = ({ you }: { you: Adventurer }) => {
  return (
    <>
      <h3 className="section-title">Going on every quest and expedition</h3>
      <div className="button-row party-picker">
        <button type="button" className="small-button small-button-picked" aria-pressed disabled>
          <HeroPortrait adventurer={you} />
          {you.name} (level {you.level})
          <PlayerHeroTag />
        </button>
      </div>
    </>
  )
}

/**
 * Buttons to pick up to MAX_PARTY (8) adventurers for the party, on top of your own character. The order they are picked in doesn't matter.
 * whyNot says why an adventurer can't go (like "Captain of the Gull"), or null if they can:
 * those are shown greyed out with the reason and can't be picked.
 * `plusYou` says "plus you" in the heading; a scouting party, which goes without you, leaves it off.
 */
export const PartyPicker = ({
  adventurers,
  party,
  whyNot,
  onChange,
  plusYou = true,
}: {
  adventurers: Adventurer[]
  party: string[]
  whyNot: (id: string) => string | null
  onChange: (party: string[]) => void
  plusYou?: boolean
}) => {
  const isFull = party.length >= MAX_PARTY
  return (
    <>
      <h3 className="section-title">
        Party ({party.length} of {MAX_PARTY}
        {plusYou && ', plus you'})
      </h3>
      <p className="shop-detail">Pick who goes.</p>
      <div className="button-row party-picker">
        {adventurers.map((adventurer) => (
          <PickButton
            key={adventurer.id}
            adventurer={adventurer}
            isPicked={party.includes(adventurer.id)}
            partyFull={isFull}
            blockedReason={whyNot(adventurer.id)}
            onToggle={() => onChange(togglePick(party, adventurer.id))}
          />
        ))}
      </div>
    </>
  )
}

/**
 * One adventurer's button in the party picker: pressed in (highlighted) while they're picked.
 * With a blockedReason (they can't go, like a ship's captain) it's greyed out and says why.
 */
const PickButton = (props: { adventurer: Adventurer; isPicked: boolean; partyFull: boolean; blockedReason: string | null; onToggle: () => void }) => {
  const { adventurer, isPicked, partyFull, blockedReason, onToggle } = props
  return (
    <button
      type="button"
      className={classNames('small-button', isPicked && 'small-button-on')}
      aria-pressed={isPicked}
      // A full party can't take more, but you can still take someone out. Someone who can't go can't be picked at all.
      disabled={blockedReason !== null || (!isPicked && partyFull)}
      onClick={onToggle}
    >
      <HeroPortrait adventurer={adventurer} />
      {adventurer.name} (level {adventurer.level})
      {blockedReason && <span className="party-pick-reason">{blockedReason}</span>}
    </button>
  )
}
