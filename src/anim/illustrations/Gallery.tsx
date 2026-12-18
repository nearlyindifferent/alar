import { useState } from 'react'
import { Illustration } from './index'
import { titles, type Topic } from './matcher'

export default function Gallery() {
  const [replay, setReplay] = useState(0)
  const [dark, setDark] = useState(document.documentElement.hasAttribute('data-dark'))
  return <main style={{ margin: 'auto', padding: '20px', maxWidth: 1350, height: '100%', overflowY: 'auto' }}>
    <header style={{display:'flex', alignItems:'center', gap:16, flexWrap:'wrap'}}>
      <h1 style={{ margin: '0 auto 0 0', fontSize: 26 }}>Learn illustrations</h1>
      <button className="lesson-action" onClick={() => setReplay(replay + 1)}>Replay</button>
      <button className="lesson-action" onClick={() => {
        document.documentElement.toggleAttribute('data-dark', !dark)
        document.documentElement.style.colorScheme = dark ? 'light' : 'dark'
        setDark(!dark)
      }}>{dark ? 'Light' : 'Dark'}</button>
    </header>
    <div key={replay} style={{display:'flex', flexWrap:'wrap', justifyContent:'center', gap:18, marginTop:24}}>
      {(Object.keys(titles) as Topic[]).map(topic =>
        <figure key={topic} style={{display:'grid', width:'min(100%, 410px)', margin:0, paddingBlock:15, gap:12}}>
          <figcaption style={{fontWeight:600, textAlign:'center', fontSize:18}}>{titles[topic]}</figcaption>
          <Illustration topic={topic} />
        </figure>)}
    </div>
  </main>
}
