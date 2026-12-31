import type { Practice } from '../useGame'

/**
 * The strip under the title during an admin's practice game (see practiceGame.ts), on every
 * screen including the character maker: it says nothing is saved, and Back to my game throws the
 * practice game away and brings the real one back. It takes the save bar's place, since nothing
 * is being saved online (or in this browser) meanwhile.
 */
export const PracticeBanner = ({ practice }: { practice: Practice }) => {
  if (!practice.on) return null
  return (
    <p className="practice-banner" role="status" data-testid="practice-banner">
      <strong>Practice game: nothing is saved.</strong>{' '}
      <button type="button" className="small-button" data-testid="practice-back" onClick={practice.leave}>
        Back to my game
      </button>
    </p>
  )
}
