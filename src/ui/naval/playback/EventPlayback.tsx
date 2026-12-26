/**
 * Plays back one thing that happened (a NavalEvent from the rules) over the
 * board, then calls onDone so the next one can play. Clicking skips it.
 */
import type { NavalEvent } from '../../../naval/events'
import type { Sea } from '../../../naval/sea'
import { BoardingBanner } from './BoardingBanner'
import { CannonShots } from './CannonShots'
import { RifleCard } from './RifleCard'

export function EventPlayback({ event, sea, onDone }: { event: NavalEvent; sea: Sea; onDone: () => void }) {
  switch (event.kind) {
    case 'broadside':
      return <CannonShots event={event} sea={sea} onDone={onDone} />
    case 'rifles':
      return <RifleCard event={event} onDone={onDone} />
    case 'boarding':
      return <BoardingBanner event={event} onDone={onDone} />
  }
}
