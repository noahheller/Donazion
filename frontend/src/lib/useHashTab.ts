'use client'
import React from 'react'

/**
 * Subscribes to a hashChange event.
 * @param callback function to call when the hash changes
 */
function subscribe(callback: () => void) {
  window.addEventListener('hashchange', callback)
  return () => window.removeEventListener('hashchange', callback)
}

/**
 * The selected tab lives in the URL hash (e.g. /donor/box/#add), so plain links like
 * <a href="#prepare"> switch tabs.
 *
 * @param tabs     every valid tab name for this page (e.g. ['prepare', 'add', ...])
 * @param fallback the tab to show when the hash is empty or isn't one of `tabs`
 * @returns [tab, select]: the current tab, and a function that switches to another tab
 */
export function useHashTab<T extends string>(tabs: readonly T[], fallback: T) {
  // Reads the hash without the leading '#', and re-renders whenever it changes.
  const hash = React.useSyncExternalStore(subscribe, () => window.location.hash.slice(1), () => '')
  // Only accept hashes this page knows about; anything else (including '') shows `fallback`.
  const tab = (tabs as readonly string[]).includes(hash) ? (hash as T) : fallback
  // Switching tabs just changes the URL hash. There's no setState here: the browser fires
  // 'hashchange', subscribe() tells React, and the component re-renders with the new tab.
  // useCallback keeps `select` the same function between renders.
  const select = React.useCallback((next: T) => { window.location.hash = next }, [])

  return [tab, select] as const
}
