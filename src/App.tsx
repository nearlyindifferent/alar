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
  return onboarded ? <Home /> : <Onboarding />
}
