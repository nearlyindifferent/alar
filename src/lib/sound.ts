// Small interface sounds (Kenney Interface Sounds, CC0, in public/sounds). Quiet by design: they mark a moment, never decorate.
// Muted by the sound switch (localStorage 'alar.sound' = '0'). Browsers only play after the first click or key press, so the
// very first logo swell is silent unless the student has already touched the page; that is fine.

// pick and back are softened (low-pass, gentle start and fade) from Kenney switch_006 and switch_007.
// voice/*: Blob's game lines, recorded once with ElevenLabs (premade voice Jessica), so they play at once and cost nothing.
export type VoiceLine = 'streak-3' | 'streak-5' | 'last-heart' | 'stars-3' | 'stars-2' | 'stars-1' | 'stars-0' | 'destination' | 'no-hearts' | 'so-close'
export type Sound = 'logo-swell' | 'logo-shine' | 'drop-1' | 'drop-2' | 'blob-born' | 'tap' | 'pick' | 'back' | 'done'

const cache = new Map<string, HTMLAudioElement>()

export const soundOn = () => typeof localStorage === 'undefined' || localStorage.getItem('alar.sound') !== '0'
export const setSoundOn = (on: boolean) => localStorage.setItem('alar.sound', on ? '1' : '0')

/** Play one sound at volume 0 to 1 (default 0.35). Never throws, never waits. */
export function play(name: Sound | `voice/${VoiceLine}`, volume = 0.35) {
  if (typeof Audio === 'undefined' || !soundOn()) return
  let base = cache.get(name)
  if (!base) { base = new Audio(`/sounds/${name}.mp3`); base.preload = 'auto'; cache.set(name, base) }
  const a = base.cloneNode() as HTMLAudioElement // a fresh copy so quick repeats overlap instead of cutting off
  a.volume = Math.max(0, Math.min(1, volume))
  void a.play().catch(() => {})
}
