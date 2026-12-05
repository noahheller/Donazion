'use client'
import React from 'react'

function subscribe(callback: () => void) {
  window.addEventListener('hashchange', callback)
  return () => window.removeEventListener('hashchange', callback)
}

/**
 * The selected tab lives in the URL hash (e.g. /donor/box/#add), so plain links like
 * <a href="#prepare"> switch tabs and the back button works.
 */
export function useHashTab<T extends string>(tabs: readonly T[], fallback: T) {
  const hash = React.useSyncExternalStore(subscribe, () => window.location.hash.slice(1), () => '')
  const tab = (tabs as readonly string[]).includes(hash) ? (hash as T) : fallback
  const select = React.useCallback((next: T) => { window.location.hash = next }, [])
  return [tab, select] as const
}
