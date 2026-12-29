/**
 * TimeBar: the thin bar that shrinks to nothing while a quick-time game's
 * clock runs (the parry arrow's window, the casting card's typing time, the
 * aiming card's time to fire).
 *
 * The shrinking is a CSS animation (each card's CSS names it under its own
 * class); this only sets how long it lasts. `restartKey` makes React draw a
 * fresh inner bar when it changes, which starts its animation over: when a
 * component's key changes, React throws the old one away and makes a new one.
 */
interface TimeBarProps {
  /** The outer bar's class, which picks the look and the animation (like "parry-timer"). */
  className: string
  /** How long the bar takes to run out, as a CSS time, like "5000ms" or "20s". */
  duration: string
  /** False to show the empty track only (the parry bar between arrows). */
  running?: boolean
  /** Change it to start the bar over. */
  restartKey?: number
}

export const TimeBar = ({ className, duration, running = true, restartKey }: TimeBarProps) => {
  return <div className={className}>{running && <div key={restartKey} style={{ animationDuration: duration }} />}</div>
}
