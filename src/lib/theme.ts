import type { ThemeName } from './types'

// Same lightness as brand blue (#1737E0 ~ oklch(0.48 0.27 266)). Chroma drops for hues that would clip at that lightness; graphite is nearly grey.
export const THEMES: Record<ThemeName, { hue: number; chroma: number; label: string }> = {
  blue: { hue: 266, chroma: 0.27, label: 'Blue' },
  violet: { hue: 295, chroma: 0.25, label: 'Violet' },
  pink: { hue: 350, chroma: 0.22, label: 'Pink' },
  red: { hue: 25, chroma: 0.21, label: 'Red' },
  orange: { hue: 50, chroma: 0.18, label: 'Orange' },
  green: { hue: 150, chroma: 0.17, label: 'Green' },
  teal: { hue: 195, chroma: 0.13, label: 'Teal' },
  graphite: { hue: 266, chroma: 0.03, label: 'Graphite' },
  brown: { hue: 55, chroma: 0.09, label: 'Brown' },
  black: { hue: 0, chroma: 0, label: 'Black' }, // subjects and chapters only: Blob's glasses are black
}

const theme = (t: ThemeName) => THEMES[t] ?? THEMES.blue // an unknown saved theme falls back to blue
export const accent = (t: ThemeName, l = 0.48) => `oklch(${t === 'black' ? Math.min(l, 0.2) : l} ${theme(t).chroma} ${theme(t).hue})`
export const accentSoft = (t: ThemeName) => `oklch(0.96 ${Math.min(0.04, theme(t).chroma)} ${theme(t).hue})`

export function applyTheme(t: ThemeName) {
  const r = document.documentElement.style
  r.setProperty('--accent', accent(t))
  r.setProperty('--blob-accent', accent(t)) // Blob's own colour, kept even where a page uses a subject colour for --accent
  r.setProperty('--accent-strong', accent(t, 0.4))
  r.setProperty('--accent-soft', accentSoft(t))
}
