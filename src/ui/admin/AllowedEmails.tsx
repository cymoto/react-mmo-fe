import { useState, type FormEvent } from 'react'
import { allowEmail, disallowEmail, type AllowedEmail } from './adminApi'
import { formatWhen } from './adminText'

/**
 * The allow list: the emails that may sign up (besides you, the admin, who always can).
 * Add one by typing it in; Remove takes it off again, which also signs that player out.
 */
export const AllowedEmails = ({ emails, onChanged }: { emails: AllowedEmail[]; onChanged: () => void }) => {
  return (
    <>
      <h3>Allowed emails ({emails.length})</h3>
      <p className="shop-detail">Only these emails (and yours) can sign in with Google.</p>
      <AddEmailForm onAdded={onChanged} />
      <ul className="admin-emails">
        {emails.map((each) => (
          <AllowedEmailRow key={each.email} allowed={each} onRemoved={onChanged} />
        ))}
      </ul>
    </>
  )
}

/** An email box and an Add button. */
const AddEmailForm = ({ onAdded }: { onAdded: () => void }) => {
  const [typed, setTyped] = useState('')
  const [failed, setFailed] = useState(false)
  const add = (event: FormEvent) => {
    event.preventDefault()
    allowEmail(typed)
      .then(() => {
        setTyped('')
        setFailed(false)
        onAdded()
      })
      .catch(() => setFailed(true))
  }
  return (
    <form className="admin-give" onSubmit={add} aria-label="Allow an email">
      <input type="email" placeholder="friend@example.com" value={typed} onChange={(event) => setTyped(event.target.value)} aria-label="Email to allow" />
      <button type="submit" className="small-button" disabled={typed.trim() === ''}>
        Add
      </button>
      {failed && <span className="admin-error">That email couldn't be added.</span>}
    </form>
  )
}

/** One allowed email, when it was added, and its Remove button. */
const AllowedEmailRow = ({ allowed, onRemoved }: { allowed: AllowedEmail; onRemoved: () => void }) => {
  const [failed, setFailed] = useState(false)
  const remove = () => {
    disallowEmail(allowed.email)
      .then(onRemoved)
      .catch(() => setFailed(true))
  }
  return (
    <li>
      {allowed.email} <span className="shop-detail">added {formatWhen(allowed.addedAt)}</span>{' '}
      <button type="button" className="small-button" onClick={remove}>
        Remove
      </button>
      {failed && <span className="admin-error"> Remove failed.</span>}
    </li>
  )
}
