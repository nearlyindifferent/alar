import { setState, getState } from './store'
import type { Settings, ThemeName } from './types'

/** Blob can change the app's settings when asked in plain words ("make the text bigger", "turn on dark mode",
 * "be more concise", "make yourself green"). Only short command-like messages count, so a real question
 * ("why is the sky blue?") still goes to Blob. Returns what Blob says back, or null when it is not a command. */
export interface SettingsReply { say: string; zoom?: number }

const COLOURS: Record<string, ThemeName> = {
  blue: 'blue', violet: 'violet', purple: 'violet', pink: 'pink', red: 'red', orange: 'orange',
  green: 'green', teal: 'teal', grey: 'graphite', gray: 'graphite', graphite: 'graphite', brown: 'brown',
}
const ON = /\b(on|enable|start|use|switch to|go)\b/
const OFF = /\b(off|disable|stop|no more|without|turn off|less)\b/

export function settingsCommand(raw: string): SettingsReply | null {
  const t = raw.trim().toLowerCase().replace(/[.!]+$/, '')
  if (!t || t.length > 80) return null
  if (t.includes('?') && !/^(can|could|would|will) you\b/.test(t)) return null
  const s = getState().settings
  const set = (patch: Partial<Settings>) => setState((st) => ({ ...st, settings: { ...st.settings, ...patch } }))
  const a11y = (patch: NonNullable<Settings['a11y']>) => set({ a11y: { ...s.a11y, ...patch } })
  const name = s.blobName || 'Blob'

  // Text size: three steps, small, normal, large. The board zooms with it so its writing changes too.
  if (/\b(text|font|words|writing|letters|everything)\b/.test(t) || /^(bigger|smaller|larger)\b/.test(t)) {
    if (/\b(bigger|larger|big|large|increase|zoom in|enlarge)\b/.test(t)) {
      if (s.a11y?.large) return { say: 'The text is already at its biggest. You can also zoom the board with the + button.', zoom: 1.15 }
      a11y(s.a11y?.small ? { small: false } : { large: true })
      return { say: 'Done: the text is bigger now. Say "make the text smaller" to undo.', zoom: 1.15 }
    }
    if (/\b(smaller|shorter|small|tiny|decrease|reduce|zoom out)\b/.test(t)) {
      if (s.a11y?.small) return { say: 'The text is already at its smallest.', zoom: 1 / 1.15 }
      a11y(s.a11y?.large ? { large: false } : { small: true })
      return { say: 'Done: the text is smaller now.', zoom: 1 / 1.15 }
    }
    if (/\b(normal|default|reset|regular)\b/.test(t)) { a11y({ large: false, small: false }); return { say: 'Done: the text is back to normal size.' } }
  }
  if (/\b(dark mode|dark theme|night mode|go dark)\b/.test(t)) {
    const on = !OFF.test(t)
    set({ dark: on }); return { say: on ? 'Done: dark mode is on.' : 'Done: dark mode is off.' }
  }
  if (/\b(light mode|light theme|day mode)\b/.test(t)) { set({ dark: false }); return { say: 'Done: light mode is on.' } }
  if (/\b(high contrast|more contrast)\b/.test(t)) {
    const on = !OFF.test(t)
    a11y({ contrast: on }); return { say: on ? 'Done: high contrast is on.' : 'Done: high contrast is off.' }
  }
  if (/\b(animations?|motion|moving)\b/.test(t) && /\b(reduce|less|calm|stop|off|fewer|no|turn off|back on|on|more)\b/.test(t)) {
    const calm = !/\b(back on|turn on|more|on again)\b/.test(t)
    a11y({ calm }); return { say: calm ? 'Done: motion is calmer now.' : 'Done: animations are back on.' }
  }
  if (/^(mute|unmute)\b/.test(t) || /\b(sound|sounds|voice|read aloud|read out|speak)\b/.test(t) && (ON.test(t) || OFF.test(t) || /\b(mute|unmute)\b/.test(t))) {
    const on = /\bunmute\b/.test(t) || (!/\bmute\b/.test(t) && !OFF.test(t))
    set({ voice: on }); return { say: on ? 'Done: sound is on.' : 'Done: sound is off.' }
  }
  // Blob's own colour
  const colour = t.match(/\b(blue|violet|purple|pink|red|orange|green|teal|grey|gray|graphite|brown)\b/)
  if (colour && /\b(you|yourself|your colou?r|blob|accent|theme colou?r|app colou?r)\b/.test(t) && /^(make|change|turn|set|be|go|switch|can you|could you|i want)\b/.test(t)) {
    set({ theme: COLOURS[colour[1]] }); return { say: `Done: I am ${colour[1]} now.` }
  }
  // How Blob answers
  if (/^(please |from now on,? |can you |could you )?(be|give( me)?|use|keep|switch to|answer|make (your )?(answers|replies))\b/.test(t)) {
    const style: Settings['answerStyle'] | null = /\b(concise|shorter|short|brief|direct)\b/.test(t) ? 'concise'
      : /\b(hints?|socratic|guide me)\b/.test(t) ? 'socratic'
      : /\b(friendly|warm|encourag\w*|kind)\b/.test(t) ? 'friendly'
      : /\b(critique|strict|point out (my )?mistakes)\b/.test(t) ? 'critique' : null
    if (style) {
      set({ answerStyle: style })
      return { say: { concise: 'Done: short and direct answers from now on.', socratic: 'Done: hints first, the full answer when you ask.', friendly: 'Done: warm answers with encouragement.', critique: 'Done: I will check your work and point out mistakes.' }[style] }
    }
  }
  // How the board writes
  if (/\b(font|writing|handwriting|lines?|strokes?|drawings?|board)\b/.test(t)) {
    const font = /\bhandwrit\w*|hand[- ]drawn font|messy font\b/.test(t) ? 'hand' : /\b(plain|simple|normal) (font|writing)\b/.test(t) ? 'plain' : /\b(modern|clean|neat) (font|writing)\b/.test(t) ? 'modern' : null
    if (font && /^(use|switch|change|make|go|give|can you|could you|i want|set)\b/.test(t)) {
      set({ boardFont: font }); return { say: `Done: I will write in the ${font === 'hand' ? 'handwriting' : font} font from now on.` }
    }
    const lines = /\b(pencil|sketchy|hand[- ]drawn|rough)\b/.test(t) ? 'pencil' : /\b(clean|straight|neat|tidy|professional)\b/.test(t) ? 'clean' : /\b(mix|mixed|bit of both)\b/.test(t) ? 'mix' : null
    if (lines && /\b(lines?|strokes?|drawings?|diagrams?)\b/.test(t) && /^(use|switch|change|make|go|give|draw|can you|could you|i want|set)\b/.test(t)) {
      set({ boardLines: lines }); return { say: `Done: ${lines === 'mix' ? 'lightly hand-drawn' : lines} lines from now on.` }
    }
  }
  // A new name
  const rename = t.match(/^(?:call yourself|your name is|rename (?:you|yourself|blob) to|change your name to|i will call you)\s+([a-z][a-z' -]{0,18})$/)
  if (rename) {
    const next = raw.trim().replace(/[.!]+$/, '').slice(-rename[1].length).trim()
    const pretty = next.charAt(0).toUpperCase() + next.slice(1)
    set({ blobName: pretty }); return { say: `Done: I am ${pretty} now. ${name} was nice too.` }
  }
  return null
}
