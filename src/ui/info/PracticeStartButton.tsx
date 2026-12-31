import type { Game } from '../useGame'

/**
 * The admin's "Try a new game (not saved)" button at the top of the Info tab. It starts a brand
 * new game from the character maker on, to see what a new player sees, while the real game waits
 * untouched (see saving/practiceGame.ts). The banner it brings up has Back to my game.
 *
 * It waits while the page is still checking the online save, so that check can't land halfway
 * through the swap.
 */
export const PracticeStartButton = ({ game }: { game: Game }) => {
  const checking = game.cloud.status === 'checking'
  return (
    <p className="shop-detail practice-start">
      <button type="button" className="small-button" data-testid="practice-start" disabled={checking} onClick={game.practice.start}>
        Try a new game (not saved)
      </button>{' '}
      Admins only. Plays a new game from the start; your real game isn't saved over and comes back as it was.
    </p>
  )
}
