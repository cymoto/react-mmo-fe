/**
 * A quest event's picture, shown big in a card over a dimmed page when its
 * small picture on the Info tab is clicked.
 *
 * The picture is 384 x 216 pixel art. It's drawn as large as fits the window,
 * with "image-rendering: pixelated" so the browser makes each pixel a sharp
 * square instead of blurring it (see .info-popup-art in info.css).
 *
 * It closes when you click anywhere outside the card (on the dimmed backdrop),
 * press Escape, or press its Close button.
 */
import { useEffect, type MouseEvent } from 'react'

interface PicturePopupProps {
  /** The picture's address, like "/art/events/shrine.png". */
  src: string
  /** The event's name, shown under the picture. */
  name: string
  onClose: () => void
}

export const PicturePopup = ({ src, name, onClose }: PicturePopupProps) => {
  useCloseOnEscape(onClose)
  // Only a click on the backdrop itself closes it: a click inside the card lands on the
  // card (or the picture), so event.target isn't the backdrop then.
  const onBackdropClick = (event: MouseEvent) => {
    if (event.target === event.currentTarget) onClose()
  }
  return (
    <div className="info-popup-backdrop" data-testid="info-picture-backdrop" onClick={onBackdropClick}>
      <div className="info-popup-card" role="dialog" aria-modal="true" aria-label={name} data-testid="info-picture-popup">
        <img className="info-popup-art" src={src} alt={name} />
        <div className="info-popup-footer">
          <h3>{name}</h3>
          <button type="button" className="small-button" data-testid="info-picture-close" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  )
}

/**
 * Calls onClose when Escape is pressed while the popup is open.
 * useEffect runs after the popup is drawn: it starts listening to the whole
 * window's key presses, and the function it gives back stops listening when the popup closes.
 */
const useCloseOnEscape = (onClose: () => void): void => {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
}
