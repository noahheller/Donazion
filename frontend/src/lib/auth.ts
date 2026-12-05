/**
 * Page-level session helpers. The login/register components (copied from the original
 * pages) save the Cognito ID token to localStorage as 'idToken'; the portal pages use
 * these helpers to decide whether to show the signed-in tabs.
 */

export type Group = 'Organization' | 'DonationCenter'

const TOKEN_KEY = 'idToken'

type Claims = {
  'cognito:username'?: string
  'cognito:groups'?: string[]
  exp?: number
}

function claims(idToken: string): Claims {
  try {
    const payload = idToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    return JSON.parse(atob(payload))
  } catch {
    return {}
  }
}

/** Returns the saved ID token if it belongs to `group` and has not expired. */
export function getSession(group: Group): string | null {
  let token: string | null = null
  try {
    token = localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
  if (!token) return null
  const { exp } = claims(token)
  if (!exp || exp * 1000 <= Date.now()) return null
  return (claims(token)['cognito:groups'] ?? []).includes(group) ? token : null
}

export function signOut() {
  try {
    localStorage.removeItem(TOKEN_KEY)
  } catch {
    // nothing to clear
  }
}

export function usernameOf(idToken: string): string {
  return claims(idToken)['cognito:username'] ?? ''
}
