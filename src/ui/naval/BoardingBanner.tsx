/**
 * A boarding played back: a banner over the board saying who boards whom and
 * the chance, then whether the ship was taken or the boarders driven back.
 */
import type { BoardingEvent } from '../../naval/events'
import { BOARDING_MS } from './timing'
import { useDoneAfter, useElapsed, useNavalTime } from './useNavalClock'

export function BoardingBanner({ event, onDone }: { event: BoardingEvent; onDone: () => void }) {
  const time = useNavalTime()
  const elapsed = useElapsed()
  useDoneAfter(BOARDING_MS * time, onDone)
  const revealed = elapsed >= (BOARDING_MS / 2) * time
  return (
    <div className="naval-boarding" role="status" onPointerDown={onDone}>
      <p>
        <strong>Boarding!</strong> ({Math.round(event.chance * 100)}% chance)
      </p>
      {revealed && <p className={event.success ? 'naval-boarding-won' : 'naval-boarding-lost'}>{event.success ? 'The ship is taken!' : 'Driven back!'}</p>}
    </div>
  )
}
