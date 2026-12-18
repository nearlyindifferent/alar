import { useSyncExternalStore } from 'react'
import { reduced } from './motion'

function subscribe(change: () => void) {
  const media = matchMedia('(prefers-reduced-motion: reduce)')
  const observer = new MutationObserver(change)
  observer.observe(document.documentElement, { attributeFilter: ['data-calm'] })
  media.addEventListener('change', change)
  return () => {
    observer.disconnect()
    media.removeEventListener('change', change)
  }
}

export const useReducedMotion = () => useSyncExternalStore(subscribe, reduced)
