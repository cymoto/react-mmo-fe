/**
 * A boarding played back: a banner over the board. When it starts: "Boarding!" (then
 * the fight on deck comes up). When it's over: whether the ship was taken or the
 * boarders driven back.
 */
import type { BoardingEvent } from '../../../naval/events'
import { BOARDING_MS, BOARDING_REVEAL_MS } from './timing'
import { useDoneAfter, useElapsed, useNavalTime } from './useNavalClock'

export const BoardingBanner = ({ event, onDone }: { event: BoardingEvent; onDone: () => void }) => {
  const time = useNavalTime()
  const elapsed = useElapsed()
  useDoneAfter(BOARDING_MS * time, onDone)
  const revealed = elapsed >= BOARDING_REVEAL_MS * time
  const over = event.outcome !== 'starts'
  return (
    <div className="naval-boarding" role="status" onPointerDown={onDone}>
      <p>
        <strong>Boarding!</strong> {over ? 'The fight on deck is over.' : 'To the deck!'}
      </p>
      {over && revealed && <p className={event.outcome === 'taken' ? 'naval-boarding-won' : 'naval-boarding-lost'}>{event.outcome === 'taken' ? 'The ship is taken!' : 'Driven back!'}</p>}
    </div>
  )
}
