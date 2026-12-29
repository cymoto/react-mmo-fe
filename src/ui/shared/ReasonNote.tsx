/**
 * The reason a button is greyed out, written beside it in small text (like
 * "Not enough copper"), or nothing at all when the button works.
 */
export const ReasonNote = ({ reason }: { reason: string | null }) => {
  if (!reason) return null
  return <span className="shop-detail">{reason}</span>
}
