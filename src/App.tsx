import { lazy, Suspense, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { Home } from './screens/Home'
import { Onboarding } from './screens/Onboarding'
import { Parent } from './screens/Parent'
import {
  buildParentSnapshot,
  getParentLink,
  parseParentHash,
  subscribeParentLink,
  syncParentLink,
  type ParentRoute,
} from './lib/parentLink'
import { getState, useAlar } from './lib/store'
import { applyTheme } from './lib/theme'
import './styles/dark.css'

// ?reset wipes saved data so the first run shows again
if (new URLSearchParams(location.search).has('reset')) { localStorage.removeItem('alar.state.v1'); location.replace('/') }

const Gallery = import.meta.env.DEV && new URLSearchParams(location.search).has('illustrations')
  ? lazy(() => import('./anim/illustrations/Gallery')) : null
import { LevelUp } from './anim/LevelUp'
import { TeamBadge } from './components/TeamBadge'
export default function App() {
  if (Gallery) return <Suspense><Gallery /></Suspense>
  return <StudyApp />
}

function StudyApp() {
  const state = useAlar((s) => s)
  const onboarded = state.settings.onboarded
  const theme = state.settings.theme
  const a11y = state.settings.a11y
  const dark = state.settings.dark
  const [parentRoute, setParentRoute] = useState<ParentRoute>(() => parseParentHash(location.hash))
  const parentLink = useSyncExternalStore(subscribeParentLink, getParentLink)

  useEffect(() => { applyTheme(theme) }, [theme])
  // Accessibility choices from Profile live on the page root, where the CSS (and motion code) can see them.
  useEffect(() => {
    const d = document.documentElement.dataset
    for (const k of ['large', 'small', 'contrast', 'calm'] as const) if (a11y?.[k]) d[k] = ''; else delete d[k]
  }, [a11y])
  useEffect(() => {
    const root = document.documentElement
    if (dark) { root.dataset.dark = ''; root.style.colorScheme = 'dark' }
    else { delete root.dataset.dark; root.style.colorScheme = '' }
  }, [dark])

  useEffect(() => {
    const onHash = () => setParentRoute(parseParentHash(location.hash))
    addEventListener('hashchange', onHash)
    return () => removeEventListener('hashchange', onHash)
  }, [])

  // Keep a linked parent's snapshot up to date a few seconds after student state changes.
  const snapshotKey = useMemo(() => {
    if (!parentLink || !onboarded) return ''
    return JSON.stringify(buildParentSnapshot(state, 0))
  }, [parentLink, onboarded, state])
  const lastSynced = useRef<{ code: string; key: string } | null>(null)
  useEffect(() => {
    if (!parentLink || !onboarded || !snapshotKey || parentRoute.mode === 'code') return
    if (lastSynced.current?.code === parentLink.code && lastSynced.current.key === snapshotKey) return
    if (!lastSynced.current || lastSynced.current.code !== parentLink.code) {
      lastSynced.current = { code: parentLink.code, key: snapshotKey }
      return
    }
    const id = window.setTimeout(() => {
      const latest = getParentLink()
      if (!latest || latest.code !== parentLink.code) return
      lastSynced.current = { code: latest.code, key: snapshotKey }
      void syncParentLink(latest, getState())
    }, 3000)
    return () => window.clearTimeout(id)
  }, [parentLink, onboarded, snapshotKey, parentRoute.mode])

  if (parentRoute.mode !== 'none') {
    return (
      <Parent
        mode={parentRoute.mode}
        code={parentRoute.mode === 'code' ? parentRoute.code : undefined}
        onBack={() => {
          location.hash = ''
          setParentRoute({ mode: 'none' })
        }}
        onOpenCode={(code) => {
          location.hash = `parent=${code}`
        }}
        onEnterCode={() => {
          location.hash = 'parent=enter'
        }}
      />
    )
  }

  return onboarded ? <><Home /><LevelUp /><TeamBadge /></> : <><Onboarding /><TeamBadge /></>
}
