/**
 * useAdminLists: loads the Admin tab's two lists (accounts and allowed emails) from the Worker,
 * and loads them again after each change so the tab always shows what the server has.
 */
import { useCallback, useEffect, useState } from 'react'
import { fetchAccounts, fetchAllowedEmails, type AdminAccount, type AllowedEmail } from './adminApi'

/** What the Admin tab shows, and a way to fetch it again. */
export interface AdminLists {
  accounts: AdminAccount[]
  allowed: AllowedEmail[]
  /** 'loading' until the first answer; 'error' when the last load failed. */
  status: 'loading' | 'ready' | 'error'
  reload: () => void
}

export const useAdminLists = (): AdminLists => {
  const [accounts, setAccounts] = useState<AdminAccount[]>([])
  const [allowed, setAllowed] = useState<AllowedEmail[]>([])
  const [status, setStatus] = useState<AdminLists['status']>('loading')

  // useCallback keeps the same function between redraws, so the effect below runs only once.
  const reload = useCallback(() => {
    Promise.all([fetchAccounts(), fetchAllowedEmails()])
      .then(([foundAccounts, foundAllowed]) => {
        setAccounts(foundAccounts)
        setAllowed(foundAllowed)
        setStatus('ready')
      })
      .catch(() => setStatus('error'))
  }, [])

  // Load the lists when the tab opens.
  useEffect(reload, [reload])
  return { accounts, allowed, status, reload }
}
