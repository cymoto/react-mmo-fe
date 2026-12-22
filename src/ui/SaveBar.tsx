import { SIGN_IN_ADDRESS } from './cloudApi'
import type { CloudSave } from './useCloudSave'

/**
 * The line under the title about saving: "Sign in with Google to save online",
 * or who's signed in with a Sign out button. Signed out, the game still saves
 * in this browser.
 */
export function SaveBar({ cloud }: { cloud: CloudSave }) {
  const { account, status, signInNote } = cloud
  // Hidden until the Google secrets are set in Cloudflare (or while running locally).
  if (!account.signInOn && !account.email) return null
  return (
    <p className="save-bar">
      {signInNote === 'error' && <span className="save-bar-error">That sign-in didn't work. </span>}
      {account.email ? (
        <>
          Saving online as <strong>{account.email}</strong>
          {status === 'error' && <span className="save-bar-error"> (the last online save failed; it tries again soon)</span>}{' '}
          <button type="button" className="small-button" onClick={cloud.signOut}>
            Sign out
          </button>
        </>
      ) : (
        <>
          Saved in this browser only.{' '}
          {/* A plain link: the browser goes to Google and comes back, so no script is needed. */}
          <a className="small-button" href={SIGN_IN_ADDRESS}>
            Sign in with Google to save online
          </a>
        </>
      )}
    </p>
  )
}
