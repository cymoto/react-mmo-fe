/**
 * A naval picture that still works when the file isn't there: if the picture
 * fails to load (onError), it draws a plain CSS box instead (the `fallback`
 * class, styled in naval.css), so the screen works while the art is being made.
 */
import { useState } from 'react'
import { classNames } from '../../shared/classNames'

interface NavalArtProps {
  src: string
  className?: string
  /** The CSS class of the stand-in box drawn when the picture can't load. */
  fallback: string
  alt?: string
}

export const NavalArt = ({ src, className, fallback, alt = '' }: NavalArtProps) => {
  // Remembers which picture failed, so a new `src` (like a ship turning) gets a fresh try.
  const [failed, setFailed] = useState<string | null>(null)
  if (failed === src) return <span className={classNames(className, 'naval-fallback', fallback)} aria-hidden={alt === ''} />
  return <img className={className} src={src} alt={alt} draggable={false} onError={() => setFailed(src)} />
}
