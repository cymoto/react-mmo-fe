/**
 * Give up (n: "battles should have a give up button to just lose"): a button beside End turn,
 * on the land battle screen (TurnBar.tsx) and the sea battle screen (NavalBattleView.tsx).
 *
 * Pressing it doesn't give up straight away: a small card asks "are you sure?" first, saying
 * what losing this battle costs (`warning`, see giveUpWords.ts). Only its own Give up button
 * sends the give up to the rules; Keep fighting closes the card.
 *
 * While `disabled` (it isn't your turn to act: the enemy turn or its playback, a fight card, a
 * walk, or an aiming, casting or strike game), the button is greyed out and the card closes.
 * The rules refuse a give up outside your turn too (battle/turns/giveUp.ts); this just keeps
 * the button from looking as if it would work.
 */
import { useState } from 'react'

interface GiveUpButtonProps {
  /** What the card says, like "Give up? The quest fails and the unused supplies come back." */
  warning: string
  disabled: boolean
  onGiveUp: () => void
}

export const GiveUpButton = ({ warning, disabled, onGiveUp }: GiveUpButtonProps) => {
  // True while the "are you sure?" card is up. Screen state only: nothing in the game changes until Give up is confirmed.
  const [asking, setAsking] = useState(false)
  const confirm = () => {
    setAsking(false)
    onGiveUp()
  }
  if (asking && !disabled) return <GiveUpCard warning={warning} onConfirm={confirm} onCancel={() => setAsking(false)} />
  return (
    <button type="button" className="small-button small-button-danger" data-testid="give-up" disabled={disabled} onClick={() => setAsking(true)}>
      Give up
    </button>
  )
}

/** The "are you sure?" card: what giving up costs, then Give up or Keep fighting. */
const GiveUpCard = ({ warning, onConfirm, onCancel }: { warning: string; onConfirm: () => void; onCancel: () => void }) => {
  return (
    // role="alertdialog" tells screen readers this is a question that needs an answer.
    <div className="give-up-card" role="alertdialog" aria-label="Give up?">
      <p className="shop-detail">{warning}</p>
      <div className="button-row">
        <button type="button" className="small-button small-button-danger" data-testid="give-up-confirm" onClick={onConfirm}>
          Give up
        </button>
        <button type="button" className="small-button" data-testid="give-up-cancel" onClick={onCancel}>
          Keep fighting
        </button>
      </div>
    </div>
  )
}
