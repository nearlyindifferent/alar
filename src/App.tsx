import { useEffect } from 'react'
import { Home } from './screens/Home'
import { Onboarding } from './screens/Onboarding'
import { useAlar } from './lib/store'
import { applyTheme } from './lib/theme'

// ?reset wipes saved data so the first run shows again
if (new URLSearchParams(location.search).has('reset')) { localStorage.removeItem('alar.state.v1'); location.replace('/') }

export default function App() {
  const onboarded = useAlar((s) => s.settings.onboarded)
  const theme = useAlar((s) => s.settings.theme)
  useEffect(() => { applyTheme(theme) }, [theme])
  // Accessibility choices from Profile live on the page root, where the CSS (and motion code) can see them.
  const a11y = useAlar((s) => s.settings.a11y)
  useEffect(() => {
    const d = document.documentElement.dataset
    for (const k of ['large', 'contrast', 'calm'] as const) if (a11y?.[k]) d[k] = ''; else delete d[k]
  }, [a11y])
  return onboarded ? <Home /> : <Onboarding />
}
