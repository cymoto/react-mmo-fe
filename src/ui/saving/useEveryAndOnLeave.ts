/**
 * useEveryAndOnLeave: runs a job (like saving) every so often, and once more
 * right away when the player leaves the page: when the tab is closed, or
 * hidden (switching tabs, or a phone going to its home screen).
 *
 * Both the browser save (useGame.ts) and the online save (useCloudSave.ts)
 * use it, so a save is never more than a few seconds old.
 *
 * About the effect: useEffect runs its function after React has drawn the
 * page, and runs the function it returns (the "cleanup") when the component
 * goes away or before running again. Here that starts the timer and the
 * listeners, and stops them again, so none are left behind.
 */
import { useEffect, useRef } from 'react'

/** The job is told whether the player is leaving, for a job that has less to do then (see syncOnline.ts). */
export const useEveryAndOnLeave = (job: (leaving: boolean) => void, everyMs: number, on = true): void => {
  // The newest job, kept in a ref so the timer always runs it without the effect restarting
  // each time the component redraws with a new function.
  const latestJob = useRef(job)
  latestJob.current = job

  useEffect(() => {
    if (!on) return
    const run = () => latestJob.current(false)
    const runOnLeave = () => latestJob.current(true)
    const runIfHidden = () => {
      if (document.visibilityState === 'hidden') runOnLeave()
    }

    const timer = setInterval(run, everyMs)
    // "pagehide" fires when the tab closes; "visibilitychange" when it's hidden (phones often skip pagehide).
    window.addEventListener('pagehide', runOnLeave)
    document.addEventListener('visibilitychange', runIfHidden)

    return () => {
      clearInterval(timer)
      window.removeEventListener('pagehide', runOnLeave)
      document.removeEventListener('visibilitychange', runIfHidden)
    }
  }, [everyMs, on])
}
