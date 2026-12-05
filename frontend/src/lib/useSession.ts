'use client'
import React from 'react'
import { getSession, type Group } from './auth'

/** Reads the saved login for `group` after mount (localStorage only exists in the browser). */
export function useSession(group: Group) {
  const [token, setToken] = React.useState<string | null>(null)
  const [ready, setReady] = React.useState(false)

  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setToken(getSession(group))
    setReady(true)
  }, [group])

  return { token, setToken, ready }
}
