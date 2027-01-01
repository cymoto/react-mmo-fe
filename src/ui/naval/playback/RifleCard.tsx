/**
 * The rifle card: like the land fight card, but two ship decks side by side.
 * The shooting ship's deck is on the left, the target's on the right, each
 * with as many sailor-riflemen standing on it as the ship has.
 *
 * The beats (timing.ts): the attackers fire (musket flashes) and the men they
 * hit on the right drop; then the survivors on the right fire back and the men
 * they hit on the left drop. Hits beyond the riflemen kill crew, written under
 * the deck. Clicking the card closes it early.
 */
import { riflemenCount } from '../../../naval/words'
import type { RifleEvent, VolleyResult } from '../../../naval/events'
import { classNames } from '../../shared/classNames'
import { NavalArt } from '../board/NavalArt'
import { NAVAL_ART } from '../board/navalArt'
import { RIFLE_FLASH_MS } from '../../../config/screenTimings'
import { RIFLE_BEATS_MS, RIFLE_NO_REPLY_CLOSE_MS } from './timing'
import { useDoneAfter, useElapsed, useNavalTime } from './useNavalClock'

type SailorPose = 'standing' | 'firing' | 'down'

export const RifleCard = ({ event, onDone }: { event: RifleEvent; onDone: () => void }) => {
  const time = useNavalTime()
  const elapsed = useElapsed()
  useDoneAfter((event.reply ? RIFLE_BEATS_MS.close : RIFLE_NO_REPLY_CLOSE_MS) * time, onDone)
  // True once that beat's time has come (scaled by the fight speed).
  const past = (ms: number) => elapsed >= ms * time
  const flashing = (ms: number) => past(ms) && !past(ms + RIFLE_FLASH_MS)

  const leftFallen = event.reply && past(RIFLE_BEATS_MS.attackersFall) ? event.reply.riflemenKilled : 0
  const rightFallen = past(RIFLE_BEATS_MS.defendersFall) ? event.volley.riflemenKilled : 0
  const leftSide = event.shooterSide
  const rightSide = leftSide === 'player' ? 'enemy' : 'player'
  return (
    <div className="naval-rifle-card" role="dialog" aria-label={`${event.shooterName}'s riflemen fire at ${event.targetName}`} onPointerDown={onDone}>
      <div className="naval-rifle-stage">
        <Deck
          side={leftSide}
          name={event.shooterName}
          count={event.shooterRiflemen}
          fallen={leftFallen}
          firing={flashing(RIFLE_BEATS_MS.attackersFire)}
          losses={event.reply && past(RIFLE_BEATS_MS.attackersFall) ? event.reply : null}
        />
        <Deck
          side={rightSide}
          name={event.targetName}
          count={event.targetRiflemen}
          fallen={rightFallen}
          firing={event.reply !== null && flashing(RIFLE_BEATS_MS.replyFire)}
          losses={past(RIFLE_BEATS_MS.defendersFall) ? event.volley : null}
          mirrored
        />
      </div>
      <p className="fight-title">
        {event.shooterName}'s riflemen fire at {event.targetName}
        {event.reply ? ', and the survivors fire back' : ''}
      </p>
    </div>
  )
}

interface DeckProps {
  side: string
  name: string
  /** Riflemen on the deck before anyone fired. */
  count: number
  /** How many of them have dropped so far (the last ones in the row). */
  fallen: number
  /** True while the standing riflemen fire (musket flashes). */
  firing: boolean
  /** The men this deck lost, once they've dropped, or null before. */
  losses: VolleyResult | null
  /** The right-hand deck faces left, so its sailors face the other ship. */
  mirrored?: boolean
}

const Deck = ({ side, name, count, fallen, firing, losses, mirrored }: DeckProps) => {
  const poses = Array.from({ length: count }, (_, index): SailorPose => (index >= count - fallen ? 'down' : firing ? 'firing' : 'standing'))
  return (
    <div className={classNames('naval-deck', `naval-deck-${side}`)}>
      <span className="naval-deck-name">{name}</span>
      <div className={classNames('naval-deck-crew', mirrored && 'naval-mirrored')}>
        {count === 0 && <span className="shop-detail">No riflemen</span>}
        {poses.map((pose, index) => (
          <Sailor key={index} pose={pose} />
        ))}
      </div>
      <NavalArt src={NAVAL_ART.deck} className={classNames('naval-deck-art', mirrored && 'naval-mirrored')} fallback="naval-deck-box" />
      <span className="naval-deck-losses">{losses && lossText(losses)}</span>
    </div>
  )
}

/** One sailor-rifleman: standing, firing (with a musket flash at the barrel) or dropped. */
const Sailor = ({ pose }: { pose: SailorPose }) => {
  const art = pose === 'down' ? NAVAL_ART.riflemanDown : pose === 'firing' ? NAVAL_ART.riflemanFiring : NAVAL_ART.rifleman
  return (
    <span className={classNames('naval-sailor', `naval-sailor-${pose}`)}>
      <NavalArt src={art} fallback={`naval-sailor-box naval-sailor-box-${pose}`} />
      {pose === 'firing' && <NavalArt src={NAVAL_ART.musketFlash} className="naval-flash" fallback="naval-flash naval-flash-box" />}
    </span>
  )
}

const lossText = (losses: VolleyResult): string => {
  if (losses.riflemenKilled + losses.crewKilled === 0) return 'No one hit'
  const parts = [losses.riflemenKilled > 0 && `−${riflemenCount(losses.riflemenKilled)}`, losses.crewKilled > 0 && `−${losses.crewKilled} crew`]
  return parts.filter(Boolean).join(', ')
}
