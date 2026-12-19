import { reduced } from '../anim/motion'

// Small interface sounds (Kenney Interface Sounds, CC0, in public/sounds). Quiet by design: they mark a moment, never decorate.
// Muted by the sound switch (localStorage 'alar.sound' = '0'). Browsers only play after the first click or key press, so the
// very first logo swell is silent unless the student has already touched the page; that is fine.

// pick and back are softened (low-pass, gentle start and fade) from Kenney switch_006 and switch_007.
// voice/*: Blob's game lines, recorded once with ElevenLabs (premade voice Jessica), so they play at once and cost nothing.
export type VoiceLine = 'streak-3' | 'streak-5' | 'last-heart' | 'stars-3' | 'stars-2' | 'stars-1' | 'stars-0' | 'destination' | 'no-hearts' | 'so-close'
export type Sound = 'logo-swell' | 'logo-shine' | 'drop-1' | 'drop-2' | 'blob-born' | 'tap' | 'pick' | 'back' | 'done'

const cache = new Map<string, HTMLAudioElement>()

export const soundOn = () => typeof localStorage === 'undefined' || localStorage.getItem('alar.sound') !== '0'
export const setSoundOn = (on: boolean) => {
  localStorage.setItem('alar.sound', on ? '1' : '0')
  if (!on) silencePencil()
}

// pencil-1..4: real pencil-on-paper recordings (Wandering Door Games, CC BY-SA 4.0, see public/sounds/LICENSE-pencil-CC-BY-SA.txt).
let pencil: AudioContext | undefined
let input: BiquadFilterNode
const clips: AudioBuffer[] = []
const playing = new Map<AudioBufferSourceNode, { owner: Animation; start: number; end: number }>()
const timeline = new WeakMap<Animation, { origin: number; lift: number }>()

export function silencePencil(owner?: Animation) {
  for (const [source, stroke] of playing) {
    if (owner && stroke.owner !== owner) continue
    source.stop()
    source.disconnect()
    playing.delete(source)
  }
}

// Skip the quiet lead-ins. Blend the last few milliseconds into the head so
// a sustained line can loop without a click.
async function loadPencil(ctx: AudioContext, index: number, from: number, to: number) {
  const response = await fetch(`/sounds/pencil-${index + 1}.mp3`)
  const recording = await ctx.decodeAudioData(await response.arrayBuffer())
  const rate = recording.sampleRate
  const length = Math.round((to - from) * rate)
  const clip = ctx.createBuffer(1, length, rate)
  const samples = recording.getChannelData(0), data = clip.getChannelData(0)
  const offset = Math.round(from * rate), fade = Math.round(.008 * rate)
  data.set(samples.subarray(offset, offset + length))
  for (let i = 0; i < fade; i++) {
    data[length - fade + i] = data[length - fade + i] * (1 - i / fade) + samples[offset - fade + i] * i / fade
  }
  clips.push(clip)
}

function preparePencil() {
  if (pencil?.state === 'running') return
  if (!soundOn() || document.hidden || reduced() || typeof AudioContext === 'undefined') return
  try {
    if (!pencil) {
      const ctx = pencil = new AudioContext()
      input = ctx.createBiquadFilter()
      input.type = 'highpass'
      input.frequency.value = 130
      const soft = ctx.createBiquadFilter()
      soft.type = 'lowpass'
      soft.frequency.value = 3400
      input.connect(soft).connect(ctx.destination)
      const windows = [[.028, .53], [.098, .299], [.319, .71], [.476, .745]]
      windows.forEach(([from, to], i) => {
        void loadPencil(ctx, i, from, to).catch(() => {})
      })
    }
    if (pencil.state === 'suspended') void pencil.resume().catch(() => {})
  } catch { /* Drawing still works without Web Audio. */ }
}

if (typeof window !== 'undefined' && typeof AudioContext !== 'undefined') {
  for (const event of ['pointerdown', 'pointerup', 'keydown']) window.addEventListener(event, preparePencil, true)
  const check = () => { if (document.hidden || reduced() || !soundOn()) silencePencil() }
  document.addEventListener('visibilitychange', check)
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', check)
  new MutationObserver(check).observe(document.documentElement, { attributeFilter: ['data-calm'] })
  window.addEventListener('storage', check)
}

/** Contact times are in milliseconds on the pencil's animation timeline. */
export function scribble(owner: Animation, down: number, up: number) {
  const ctx = pencil
  if (ctx?.state !== 'running' || !clips.length || !soundOn() || document.hidden || reduced()) return
  const now = ctx.currentTime
  // Keep one clock origin through a run of letters. Sampling the two clocks
  // afresh on every frame can erase a short gap. Resync during longer lifts.
  const previous = timeline.get(owner)
  const frameOrigin = now - Number(owner.currentTime) / 1000
  const origin = previous && down - previous.lift < 18 ? previous.origin : frameOrigin
  const start = Math.max(now, origin + down / 1000), end = origin + up / 1000
  if (end <= start) return
  timeline.set(owner, { origin, lift: up })
  // A split board may have two writers. Future, non-overlapping contacts
  // don't count against the two simultaneous voices.
  let overlaps = 0
  for (const other of playing.values()) {
    if (other.start < end && other.end > start && ++overlaps >= 2) return
  }
  const source = ctx.createBufferSource()
  source.buffer = clips[Math.floor(Math.random() * clips.length)]
  source.loop = true
  source.playbackRate.value = .91 + Math.random() * .15
  const gain = ctx.createGain()
  const level = .17 + Math.random() * .05
  const fade = Math.min(.008, (end - start) / 3)
  gain.gain.setValueAtTime(0, start).linearRampToValueAtTime(level, start + fade / 2)
    .setValueAtTime(level, end - fade).linearRampToValueAtTime(0, end)
  source.connect(gain).connect(input)
  playing.set(source, { owner, start, end })
  source.onended = () => { playing.delete(source); source.disconnect(); gain.disconnect() }
  source.start(start)
  source.stop(end)
}

/** Play one sound at volume 0 to 1 (default 0.35). Never throws, never waits. */
export function play(name: Sound | `voice/${VoiceLine}`, volume = 0.35) {
  if (typeof Audio === 'undefined' || !soundOn()) return
  let base = cache.get(name)
  if (!base) { base = new Audio(`/sounds/${name}.mp3`); base.preload = 'auto'; cache.set(name, base) }
  const a = base.cloneNode() as HTMLAudioElement // a fresh copy so quick repeats overlap instead of cutting off
  a.volume = Math.max(0, Math.min(1, volume))
  void a.play().catch(() => {})
}
