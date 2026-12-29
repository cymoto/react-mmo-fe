/**
 * Plays back one thing that happened (a NavalEvent from the rules) over the
 * board, then calls onDone so the next one can play. Clicking skips it.
 * `battle` is the battle as the rules left it (the sailing ship's picture comes from it).
 */
import type { NavalEvent } from '../../../naval/events'
import type { NavalBattle } from '../../../naval/navalBattle'
import { BoardingBanner } from './BoardingBanner'
import { CannonShots } from './CannonShots'
import { RifleCard } from './RifleCard'
import { ShipGlide } from './ShipGlide'

export const EventPlayback = ({ event, battle, onDone }: { event: NavalEvent; battle: NavalBattle; onDone: () => void }) => {
  const { sea } = battle
  switch (event.kind) {
    case 'sail':
      return <ShipGlide event={event} battle={battle} onDone={onDone} />
    case 'broadside':
      return <CannonShots event={event} sea={sea} onDone={onDone} />
    case 'rifles':
      return <RifleCard event={event} onDone={onDone} />
    case 'boarding':
      return <BoardingBanner event={event} onDone={onDone} />
  }
}
