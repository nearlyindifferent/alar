import { AnimatedLogo } from '../anim/AnimatedLogo'
import './teamBadge.css'

// For the demo video only: open the app once with ?credit to pin the team card in the corner, ?credit=off to hide it.
const flag = new URLSearchParams(location.search).get('credit')
if (flag !== null) localStorage.setItem('alar.credit', flag === 'off' ? '0' : '1')

export function TeamBadge() {
  if (localStorage.getItem('alar.credit') !== '1') return null
  return (
    <aside className="team-badge" aria-label="Made by team ARIS">
      <AnimatedLogo size={30} play="loop" color="currentColor" />
      <span><b>Made by Team ARIS</b><small>Areeb, Grade 8 · SK Ashraful Al Jameo, Grade 9</small></span>
    </aside>
  )
}
