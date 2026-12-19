import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type PointerEvent as ReactPointerEvent, type RefObject } from 'react'
import { smooth, useMotionFrame } from '../anim/Gooey'
import { holdPosition, move, still } from '../anim/startMotion'
import { cue } from '../anim/onboardingSound'
import { LiquidBlob } from '../anim/LiquidBlob'
import { CardPattern, useCardFace } from '../anim/cardMotion'
import { addMark, grade, gradeAdvice, parseMark, predict, removeMark } from '../lib/actions'
import { DEFAULT_RATING, formatDelta } from '../lib/journey'
import {
  createParentLink,
  getParentLink,
  parentAddressLabel,
  parentShareUrl,
  qrSvgData,
  subscribeParentLink,
  unlinkParent,
} from '../lib/parentLink'
import { cardTier, hasPlayed, overallFromRating, profileStats, tierLabel, tierRank, type CardTier } from '../lib/profile'
import { getState, setState, useAlar } from '../lib/store'
import { accent } from '../lib/theme'
import type { AppState, CardStyle, Subject } from '../lib/types'
import { BlobSettings } from './BlobSettings'
import '../styles/game.css'
import '../anim/card.css'
import '../styles/parent.css'

const WEEK = 7 * 86_400_000
const TIER_KEY = 'alar.card.tier'
const MAX_TILT = 11

function isCardTier(v: string | null): v is CardTier {
  return v === 'bronze' || v === 'silver' || v === 'gold' || v === 'special'
}

function readStoredTier(): CardTier | null {
  try {
    const v = localStorage.getItem(TIER_KEY)
    if (isCardTier(v)) return v
  } catch {
    /* ignore storage issues */
  }
  return null
}

function writeStoredTier(tier: CardTier) {
  try {
    localStorage.setItem(TIER_KEY, tier)
  } catch {
    /* ignore storage issues */
  }
}

type ParticleShape = 'drop' | 'teardrop' | 'spark' | 'arc'
type ParticleTone = 'lime' | 'blue'

interface SpecialParticleSpec {
  id: string
  mode: 'orbit' | 'float' | 'drift'
  shape: ParticleShape
  tone: ParticleTone
  size: number
  restX: number
  restY: number
  restZ: number
  orbitCx?: number
  orbitCy?: number
  orbitRx?: number
  orbitRy?: number
  orbitSpeed?: number
  orbitPhase?: number
  zMin?: number
  zMax?: number
  zPhase?: number
  floatAx?: number
  floatAy?: number
  floatFx?: number
  floatFy?: number
  floatPhase?: number
  driftPeriod?: number
  driftPhase?: number
  driftCurl?: number
  pulseSpeed: number
  pulsePhase: number
  burstDelay: number
  burstBoost: number
  baseRotate: number
  spinSpeed: number
}

const BURST_DURATION = 1.4
const BLOB_ORIGIN_X = 0.47
const BLOB_ORIGIN_Y = 0.24
const BLOB_ORIGIN_Z = 34

const SPECIAL_PARTICLES: readonly SpecialParticleSpec[] = [
  // 4 full-card 3D orbiters (front across top/sides, behind black card on bottom pass)
  {
    id: 'orb-lime-hi',
    mode: 'orbit',
    shape: 'drop',
    tone: 'lime',
    size: 24,
    restX: -0.055,
    restY: 0.16,
    restZ: 60,
    orbitCx: 0.49,
    orbitCy: 0.45,
    orbitRx: 0.565,
    orbitRy: 0.53,
    orbitSpeed: 0.42,
    orbitPhase: 2.55,
    zMin: -18,
    zMax: 68,
    zPhase: 0,
    pulseSpeed: 2.1,
    pulsePhase: 0.2,
    burstDelay: 0,
    burstBoost: 1.32,
    baseRotate: 0,
    spinSpeed: 0,
  },
  {
    id: 'orb-blue-tear',
    mode: 'orbit',
    shape: 'teardrop',
    tone: 'blue',
    size: 28,
    restX: 1.03,
    restY: 0.04,
    restZ: 56,
    orbitCx: 0.5,
    orbitCy: 0.44,
    orbitRx: 0.565,
    orbitRy: 0.52,
    orbitSpeed: -0.34,
    orbitPhase: -0.65,
    zMin: -16,
    zMax: 62,
    zPhase: 0.22,
    pulseSpeed: 1.75,
    pulsePhase: 1.4,
    burstDelay: 0.03,
    burstBoost: 1.34,
    baseRotate: -24,
    spinSpeed: 16,
  },
  {
    id: 'orb-spark-lime',
    mode: 'orbit',
    shape: 'spark',
    tone: 'lime',
    size: 28,
    restX: -0.055,
    restY: 0.37,
    restZ: 64,
    orbitCx: 0.49,
    orbitCy: 0.46,
    orbitRx: 0.57,
    orbitRy: 0.54,
    orbitSpeed: 0.28,
    orbitPhase: 3.15,
    zMin: -14,
    zMax: 70,
    zPhase: -0.2,
    pulseSpeed: 2.5,
    pulsePhase: 2.6,
    burstDelay: 0.05,
    burstBoost: 1.3,
    baseRotate: 0,
    spinSpeed: 28,
  },
  {
    id: 'orb-dot-blue',
    mode: 'orbit',
    shape: 'drop',
    tone: 'blue',
    size: 18,
    restX: 1.045,
    restY: 0.55,
    restZ: 46,
    orbitCx: 0.5,
    orbitCy: 0.44,
    orbitRx: 0.555,
    orbitRy: 0.51,
    orbitSpeed: -0.54,
    orbitPhase: 0.15,
    zMin: -18,
    zMax: 50,
    zPhase: 0.1,
    pulseSpeed: 2.8,
    pulsePhase: 3.9,
    burstDelay: 0.07,
    burstBoost: 1.34,
    baseRotate: 0,
    spinSpeed: 0,
  },
  // 3 graphic corner/edge floaters (strokes + spark echoing G5 breakout frame)
  {
    id: 'arc-tl',
    mode: 'float',
    shape: 'arc',
    tone: 'blue',
    size: 54,
    restX: 0.02,
    restY: 0.03,
    restZ: 34,
    floatAx: 0.02,
    floatAy: 0.024,
    floatFx: 0.68,
    floatFy: 0.52,
    floatPhase: 0.4,
    pulseSpeed: 1.45,
    pulsePhase: 0.8,
    burstDelay: 0.04,
    burstBoost: 1.24,
    baseRotate: -8,
    spinSpeed: 0,
  },
  {
    id: 'arc-br',
    mode: 'float',
    shape: 'arc',
    tone: 'lime',
    size: 46,
    restX: 1.015,
    restY: 0.72,
    restZ: 28,
    floatAx: 0.016,
    floatAy: 0.026,
    floatFx: 0.58,
    floatFy: 0.74,
    floatPhase: 2.1,
    pulseSpeed: 1.6,
    pulsePhase: 2.2,
    burstDelay: 0.08,
    burstBoost: 1.18,
    baseRotate: 148,
    spinSpeed: 0,
  },
  {
    id: 'spark-tr',
    mode: 'float',
    shape: 'spark',
    tone: 'lime',
    size: 26,
    restX: 1.02,
    restY: 0.06,
    restZ: 58,
    floatAx: 0.02,
    floatAy: 0.026,
    floatFx: 0.85,
    floatFy: 0.62,
    floatPhase: 4.0,
    pulseSpeed: 2.35,
    pulsePhase: 1.1,
    burstDelay: 0.02,
    burstBoost: 1.24,
    baseRotate: 12,
    spinSpeed: -22,
  },
  // 5 deep-thought drifters that leave Blob, curve past the frame, and return
  {
    id: 'drift-tl',
    mode: 'drift',
    shape: 'drop',
    tone: 'blue',
    size: 24,
    restX: -0.06,
    restY: 0.13,
    restZ: 66,
    driftPeriod: 5.2,
    driftPhase: 0.16,
    driftCurl: 0.34,
    pulseSpeed: 1.9,
    pulsePhase: 0.5,
    burstDelay: 0.01,
    burstBoost: 1.36,
    baseRotate: 0,
    spinSpeed: 0,
  },
  {
    id: 'drift-top',
    mode: 'drift',
    shape: 'drop',
    tone: 'lime',
    size: 21,
    restX: 0.21,
    restY: -0.075,
    restZ: 56,
    driftPeriod: 4.6,
    driftPhase: 0.42,
    driftCurl: -0.28,
    pulseSpeed: 2.2,
    pulsePhase: 1.9,
    burstDelay: 0.03,
    burstBoost: 1.32,
    baseRotate: 0,
    spinSpeed: 0,
  },
  {
    id: 'drift-tr',
    mode: 'drift',
    shape: 'teardrop',
    tone: 'lime',
    size: 24,
    restX: 0.88,
    restY: -0.065,
    restZ: 62,
    driftPeriod: 5.8,
    driftPhase: 0.64,
    driftCurl: 0.3,
    pulseSpeed: 1.85,
    pulsePhase: 3.1,
    burstDelay: 0.05,
    burstBoost: 1.28,
    baseRotate: 22,
    spinSpeed: 14,
  },
  {
    id: 'drift-ml',
    mode: 'drift',
    shape: 'drop',
    tone: 'blue',
    size: 22,
    restX: -0.065,
    restY: 0.54,
    restZ: 72,
    driftPeriod: 6.1,
    driftPhase: 0.28,
    driftCurl: -0.36,
    pulseSpeed: 2.05,
    pulsePhase: 4.4,
    burstDelay: 0.06,
    burstBoost: 1.32,
    baseRotate: 0,
    spinSpeed: 0,
  },
  {
    id: 'drift-mr',
    mode: 'drift',
    shape: 'drop',
    tone: 'lime',
    size: 20,
    restX: 1.045,
    restY: 0.43,
    restZ: 50,
    driftPeriod: 4.9,
    driftPhase: 0.86,
    driftCurl: 0.26,
    pulseSpeed: 2.45,
    pulsePhase: 5.2,
    burstDelay: 0.09,
    burstBoost: 1.22,
    baseRotate: 0,
    spinSpeed: 0,
  },
]

function driftReach(cycle: number) {
  if (cycle < 0.06 || cycle > 0.96) return 0
  if (cycle < 0.36) return smooth((cycle - 0.06) / 0.3)
  if (cycle < 0.68) return 1 + 0.05 * Math.sin(((cycle - 0.36) / 0.32) * Math.PI)
  return 1 - smooth((cycle - 0.68) / 0.28)
}

function useSpecialStage(active: boolean, burstSeq: number) {
  const cardRef = useRef<HTMLElement>(null)
  const particleRefs = useRef<(HTMLSpanElement | null)[]>([])
  const haloRefs = useRef<(SVGSVGElement | null)[]>([])
  const sizeRef = useRef({ w: 380, h: 410 })
  const hovering = useRef(false)
  const target = useRef({ x: 0, y: 0 })
  const state = useRef({
    x: 0,
    y: 0,
    time: 0,
    burstAge: 0,
    lastBurstKey: '',
  })

  useEffect(() => {
    const el = cardRef.current
    if (!active || !el) return
    const update = () => {
      const w = el.clientWidth || 380
      sizeRef.current = { w, h: w * 1.08 }
    }
    update()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [active])

  const resetVars = (el: HTMLElement | null) => {
    if (!el) return
    el.style.setProperty('--rx', '0deg')
    el.style.setProperty('--ry', '0deg')
    el.style.setProperty('--px', '0')
    el.style.setProperty('--py', '0')
  }

  const wake = useMotionFrame((dt, reduced) => {
    const el = cardRef.current
    if (!el) return false
    const st = state.current

    if (!active) {
      hovering.current = false
      target.current = { x: 0, y: 0 }
      st.x = 0
      st.y = 0
      st.lastBurstKey = ''
      resetVars(el)
      return false
    }

    const burstKey = `special:${burstSeq}`
    if (st.lastBurstKey !== burstKey) {
      st.lastBurstKey = burstKey
      st.burstAge = 0
    }

    const { w, h } = sizeRef.current
    const scaleRatio = Math.max(0.76, Math.min(1.12, w / 380))

    if (reduced) {
      hovering.current = false
      target.current = { x: 0, y: 0 }
      st.x = 0
      st.y = 0
      resetVars(el)
      SPECIAL_PARTICLES.forEach((p, i) => {
        const node = particleRefs.current[i]
        if (!node) return
        const px = p.restX * w
        const py = p.restY * h
        node.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, ${p.restZ}px) translate(-50%, -50%) rotate(${p.baseRotate}deg) scale(${scaleRatio.toFixed(3)})`
        node.style.opacity = '0.94'
        const halo = haloRefs.current[i]
        if (halo) {
          halo.style.transform = 'scale(1.18)'
          halo.style.opacity = '0.28'
        }
      })
      return false
    }

    st.time += dt
    if (st.burstAge < BURST_DURATION) {
      st.burstAge = Math.min(BURST_DURATION, st.burstAge + dt)
    }

    const coarse = typeof matchMedia !== 'undefined' && matchMedia('(hover: none)').matches
    let tx = target.current.x
    let ty = target.current.y
    if (coarse && !hovering.current) {
      tx = 0.42 * Math.sin(st.time * 0.88)
      ty = 0.32 * Math.sin(st.time * 0.64 + 0.85)
    }

    if (dt > 0) {
      const rate = hovering.current ? 12 : coarse ? 5 : 6.5
      const k = 1 - Math.exp(-rate * dt)
      st.x += (tx - st.x) * k
      st.y += (ty - st.y) * k
    }

    if (!coarse && !hovering.current && Math.abs(st.x) < 0.0008 && Math.abs(st.y) < 0.0008) {
      st.x = 0
      st.y = 0
    }

    el.style.setProperty('--rx', `${(-st.y * MAX_TILT).toFixed(3)}deg`)
    el.style.setProperty('--ry', `${(st.x * MAX_TILT).toFixed(3)}deg`)
    el.style.setProperty('--px', st.x.toFixed(4))
    el.style.setProperty('--py', st.y.toFixed(4))

    const t = st.time
    SPECIAL_PARTICLES.forEach((p, i) => {
      const node = particleRefs.current[i]
      if (!node) return

      let nx = p.restX
      let ny = p.restY
      let nz = p.restZ
      let baseOpacity = 0.94
      let baseScale = 1
      let angleDeg = p.baseRotate + p.spinSpeed * t

      if (p.mode === 'orbit') {
        const a = (p.orbitPhase ?? 0) + t * (p.orbitSpeed ?? 0.35)
        nx = (p.orbitCx ?? 0.5) + (p.orbitRx ?? 0.55) * Math.cos(a)
        ny = (p.orbitCy ?? 0.44) + (p.orbitRy ?? 0.48) * Math.sin(a)
        const zMin = p.zMin ?? -16
        const zMax = p.zMax ?? 58
        const zMid = (zMin + zMax) * 0.5
        const zAmp = (zMax - zMin) * 0.5
        // Negative sin puts the particle in front across the top/sides and behind the black card across the bottom.
        nz = zMid - zAmp * Math.sin(a + (p.zPhase ?? 0))
        if (p.shape === 'teardrop') {
          angleDeg = ((a + Math.PI * 0.5) * 180) / Math.PI
        }
      } else if (p.mode === 'float') {
        const ph = p.floatPhase ?? 0
        nx = p.restX + (p.floatAx ?? 0.02) * Math.sin(t * (p.floatFx ?? 0.7) + ph)
        ny = p.restY + (p.floatAy ?? 0.025) * Math.cos(t * (p.floatFy ?? 0.55) + ph * 1.3)
        nz = p.restZ + 6 * Math.sin(t * 0.9 + ph)
        angleDeg = p.baseRotate + p.spinSpeed * t + 7 * Math.sin(t * 0.8 + ph)
      } else {
        const period = p.driftPeriod ?? 5.2
        const cycle = (t / period + (p.driftPhase ?? 0)) % 1
        const reach = driftReach(cycle)
        const dx = p.restX - BLOB_ORIGIN_X
        const dy = p.restY - BLOB_ORIGIN_Y
        const curl = (p.driftCurl ?? 0.3) * Math.sin(Math.PI * Math.min(1, reach))
        const c = Math.cos(curl)
        const s = Math.sin(curl)
        nx = BLOB_ORIGIN_X + (dx * c - dy * s) * reach
        ny = BLOB_ORIGIN_Y + (dx * s + dy * c) * reach
        // Emerge from behind Blob's silhouette and lift forward only after clearing Blob's face.
        const depthLift = smooth((reach - 0.36) / 0.44)
        nz = BLOB_ORIGIN_Z + (p.restZ - BLOB_ORIGIN_Z) * depthLift
        baseOpacity = 0.96 * smooth((reach - 0.14) / 0.28)
        baseScale = 0.28 + 0.72 * smooth((reach - 0.1) / 0.32)
      }

      // Arrival / tier-up burst: launch radially out from Blob, overshoot, and settle cleanly into orbit.
      let burstHalo = 0
      if (st.burstAge < BURST_DURATION) {
        const localT = Math.max(0, st.burstAge - p.burstDelay)
        const span = Math.max(0.2, BURST_DURATION - p.burstDelay)
        const u = Math.min(1, localT / span)
        const launch = smooth(u / 0.24)
        const kick = Math.sin(Math.PI * Math.min(1, u / 0.74)) * Math.exp(-2.6 * u)
        const radial = launch + (p.burstBoost - 1) * 1.85 * kick

        // During the burst, drifters burst all the way to their apogee before easing into their live cycle.
        const apogeeBlend = p.mode === 'drift' ? 1 - smooth((u - 0.52) / 0.48) : 0
        const targetX = nx + (p.restX - nx) * apogeeBlend
        const targetY = ny + (p.restY - ny) * apogeeBlend
        const targetZ = nz + (p.restZ - nz) * apogeeBlend

        const dx = targetX - BLOB_ORIGIN_X
        const dy = targetY - BLOB_ORIGIN_Y
        const swirl = 0.26 * kick * (i % 2 === 0 ? 1 : -1)
        const cs = Math.cos(swirl)
        const sn = Math.sin(swirl)
        nx = BLOB_ORIGIN_X + (dx * cs - dy * sn) * radial
        ny = BLOB_ORIGIN_Y + (dx * sn + dy * cs) * radial
        nz = BLOB_ORIGIN_Z + (targetZ - BLOB_ORIGIN_Z) * Math.min(1.2, radial)

        const burstVis = smooth(u / 0.14)
        baseOpacity = (baseOpacity + (0.98 - baseOpacity) * apogeeBlend) * burstVis
        baseScale = (baseScale + (1 - baseScale) * apogeeBlend) * (0.25 + 0.75 * smooth(u / 0.16)) * (1 + 0.28 * kick)
        burstHalo = Math.min(1, kick * 2.1)
      }

      // Keep right-edge overshoot clear of the intro column & tier chips while letting top/left burst wide.
      nx = Math.min(1.075, nx)

      // Depth-scaled parallax response to 3D tilt: nearer particles shift noticeably more.
      const depthNorm = Math.max(0.06, (nz + 20) / 92)
      const tiltShift = depthNorm * 30 * scaleRatio
      const px = nx * w + st.x * tiltShift
      const py = ny * h + st.y * tiltShift * 0.85

      // Gentle radioactive pulse (transform + opacity only).
      const pulse = 0.5 + 0.5 * Math.sin(t * p.pulseSpeed + p.pulsePhase)
      const finalScale = scaleRatio * baseScale * (0.93 + 0.13 * pulse)
      const finalOpacity = Math.max(0, Math.min(1, baseOpacity * (0.8 + 0.2 * pulse)))

      node.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, ${nz.toFixed(1)}px) translate(-50%, -50%) rotate(${angleDeg.toFixed(1)}deg) scale(${finalScale.toFixed(3)})`
      node.style.opacity = finalOpacity.toFixed(3)

      const halo = haloRefs.current[i]
      if (halo) {
        const haloScale = 1.08 + 0.44 * pulse + 0.38 * burstHalo
        const haloOpacity = Math.min(0.88, 0.22 + 0.36 * pulse + 0.34 * burstHalo)
        halo.style.transform = `scale(${haloScale.toFixed(3)})`
        halo.style.opacity = haloOpacity.toFixed(3)
      }
    })

    return true
  }, `${active}:${burstSeq}`)

  const onPointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    if (!active || e.pointerType === 'touch') return
    const el = cardRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const nx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width) * 2 - 1))
    const ny = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height) * 2 - 1))
    target.current = { x: nx, y: ny }
    hovering.current = true
    wake.current()
  }

  const onPointerLeave = () => {
    if (!active) return
    hovering.current = false
    target.current = { x: 0, y: 0 }
    wake.current()
  }

  return { cardRef, particleRefs, haloRefs, onPointerMove, onPointerLeave }
}

function ParticleGraphic({ shape, tone }: { shape: ParticleShape; tone: ParticleTone }) {
  const fill = tone === 'lime' ? '#e0ff56' : 'var(--accent, #1d3fe0)'
  const ringStroke = tone === 'lime' ? '#0b0b0c' : 'none'
  const ringOpacity = tone === 'lime' ? 0.42 : 0
  if (shape === 'arc') {
    return (
      <path
        d="M6 26 A22 22 0 0 1 26 6"
        fill="none"
        stroke={fill}
        strokeWidth="4.2"
        strokeLinecap="round"
      />
    )
  }
  if (shape === 'spark') {
    return (
      <path
        d="M16 2 Q17.6 14 30 16 Q17.6 18 16 30 Q14.4 18 2 16 Q14.4 14 16 2Z"
        fill={fill}
        stroke={ringStroke}
        strokeOpacity={ringOpacity}
        strokeWidth="1.2"
      />
    )
  }
  if (shape === 'teardrop') {
    return (
      <path
        d="M16 4 C22.5 5 27.5 11.5 26 18.2 C24.6 24.4 18.2 28.4 12.2 26.2 C6.6 24.2 4.6 17.5 7.4 12 C9.6 7.8 12.2 3.4 16 4Z"
        fill={fill}
        stroke={ringStroke}
        strokeOpacity={ringOpacity}
        strokeWidth="1.2"
      />
    )
  }
  return (
    <circle
      cx="16"
      cy="16"
      r="10.5"
      fill={fill}
      stroke={ringStroke}
      strokeOpacity={ringOpacity}
      strokeWidth="1.2"
    />
  )
}

function ParticleHalo({ shape, tone, index }: { shape: ParticleShape; tone: ParticleTone; index: number }) {
  // Paired radioactive pulse layer: lime halos around Blob blue, alternating lime & Blob blue rings around lime.
  const pulseColor = tone === 'blue' ? '#d9ff4a' : index % 2 === 0 ? 'var(--accent, #1d3fe0)' : '#c6f020'
  if (shape === 'arc') {
    return (
      <path
        d="M6 26 A22 22 0 0 1 26 6"
        fill="none"
        stroke={pulseColor}
        strokeWidth="7.5"
        strokeLinecap="round"
      />
    )
  }
  if (shape === 'spark') {
    return (
      <path
        d="M16 2 Q17.6 14 30 16 Q17.6 18 16 30 Q14.4 18 2 16 Q14.4 14 16 2Z"
        fill="none"
        stroke={pulseColor}
        strokeWidth="2.6"
      />
    )
  }
  return (
    <circle
      cx="16"
      cy="16"
      r="13.5"
      fill="none"
      stroke={pulseColor}
      strokeWidth="2.6"
    />
  )
}

/** Animated flat graphic droplets, sparks, and strokes orbiting the uranium Special card in 3D depth. */
function SpecialParticles({
  particleRefs,
  haloRefs,
}: {
  particleRefs: RefObject<(HTMLSpanElement | null)[]>
  haloRefs: RefObject<(SVGSVGElement | null)[]>
}) {
  return (
    <div className="player-card-particles" aria-hidden="true">
      {SPECIAL_PARTICLES.map((p, i) => (
        <span
          key={p.id}
          ref={(el) => {
            particleRefs.current[i] = el
          }}
          className={`uranium-particle uranium-particle-${p.tone}`}
          style={{ width: p.size, height: p.size }}
        >
          <svg
            ref={(el) => {
              haloRefs.current[i] = el
            }}
            className="uranium-particle-halo"
            viewBox="0 0 32 32"
            aria-hidden="true"
          >
            <ParticleHalo shape={p.shape} tone={p.tone} index={i} />
          </svg>
          <svg
            className="uranium-particle-core"
            viewBox="0 0 32 32"
            aria-hidden="true"
          >
            <ParticleGraphic shape={p.shape} tone={p.tone} />
          </svg>
        </span>
      ))}
    </div>
  )
}

const tiers: CardTier[] = ['bronze', 'silver', 'gold', 'special']
const FLOOR: Record<CardTier, number> = { bronze: 1, silver: 65, gold: 75, special: 85 }

function TierEmblem({ tier }: { tier: CardTier }) {
  return (
    <svg viewBox="0 0 32 32" fill="currentColor" aria-hidden>
      {tier === 'bronze' && <circle cx="16" cy="16" r="10" fill="none" stroke="currentColor" strokeWidth="6" />}
      {tier === 'silver' && <path d="M16 0 29 16 16 32 3 16Z" />}
      {tier === 'gold' && <path d="m16 0 4.5 10.5L32 12l-8.5 7.6L26 31l-10-6-10 6 2.5-11.4L0 12l11.5-1.5Z" />}
      {tier === 'special' && <path d="M13 4Q15 16 26 18Q15 20 13 32Q11 20 0 18Q11 16 13 4M25 0Q26 6 32 7Q26 8 25 14Q24 8 18 7Q24 6 25 0" />}
    </svg>
  )
}

function Overall({ value }: { value: number }) {
  const number = useRef<HTMLElement>(null)
  const elapsed = useRef(0)
  useMotionFrame((dt, reduced) => {
    elapsed.current += dt
    const t = reduced ? 1 : Math.min(1, elapsed.current / .85)
    number.current!.textContent = String(Math.round(value * (1 - (1 - t) ** 3)))
    return t < 1
  }, value)
  return <strong ref={number} className="player-card-ovr" aria-hidden>{value}</strong>
}

function PosterBlob({ name, tierUp }: { name: string; tierUp: boolean }) {
  const look = useAlar(s => s.settings.look)
  const [hover, setHover] = useState(false)
  const [cheer, setCheer] = useState(false)
  const timeout = useRef<number>(0)
  useEffect(() => () => window.clearTimeout(timeout.current), [])

  // Leave room above the glasses for hats/headphones, and around them for extras.
  const headwear = !!(look && (look.hat !== 'none' || look.hair !== 'none' || look.extra === 'headphones'))
  const accessory = !!(look && ['bow', 'scarf', 'book', 'pencil'].includes(look.extra))
  const celebrating = cheer || tierUp
  return (
    <button
      type="button"
      className="player-card-art"
      data-headwear={headwear}
      data-accessory={accessory}
      data-cheer={celebrating}
      aria-label={`Cheer with ${name}`}
      onPointerEnter={e => { if (e.pointerType === 'mouse') setHover(true) }}
      onPointerLeave={() => setHover(false)}
      onClick={() => {
        if (celebrating) return
        setCheer(true)
        timeout.current = window.setTimeout(() => setCheer(false), 1050)
      }}
    >
      <LiquidBlob mood={celebrating ? 'happy' : 'idle'} followPointer={hover}
        lookAt={hover ? undefined : { x: -.32, y: -.22 }} />
    </button>
  )
}

/** Profile: Blob's FIFA-style player card, core game stats, Customise Blob, and the grade tracker. */
export function Profile() {
  const s = useAlar((x) => x)
  const [custom, setCustom] = useState(false)
  const [tierUp, setTierUp] = useState(false)
  const [tierUpSeq, setTierUpSeq] = useState(0)

  const rating = typeof s.rating === 'number' && Number.isFinite(s.rating) ? s.rating : DEFAULT_RATING
  const overall = overallFromRating(rating)
  const tier = cardTier(overall)
  const isSpecial = false // Special keeps its colours but sits like every other card (Areeb: the breakout covered the card)
  const stats = profileStats(s)
  const fresh = !hasPlayed(s) // nothing done yet: dashes, not a fake 50
  const { cardRef, particleRefs, haloRefs, onPointerMove, onPointerLeave } = useSpecialStage(isSpecial, tierUpSeq)
  const card = earnedCards(s).has(s.settings.card ?? 'tier') ? s.settings.card ?? 'tier' : 'tier'
  const face = useCardFace(card, cardRef)

  useEffect(() => {
    const prev = readStoredTier()
    if (prev && tierRank(tier) > tierRank(prev)) {
      setTierUp(true)
      setTierUpSeq((n) => n + 1)
    }
    writeStoredTier(tier)
  }, [tier])

  useEffect(() => {
    if (!tierUp) return
    const id = window.setTimeout(() => setTierUp(false), 1800)
    return () => window.clearTimeout(id)
  }, [tierUp, tier, tierUpSeq])

  const stars = Object.values(s.journeys ?? {}).reduce((n, j) => n + j.levels.reduce((m, l) => m + l.stars, 0), 0)
  const doneThisWeek = s.tasks.filter((t) => t.done && (t.doneAt ?? 0) > Date.now() - WEEK).length
  const advice = gradeAdvice(s)

  const lastDelta =
    typeof s.lastRatingDelta === 'number' && Number.isFinite(s.lastRatingDelta)
      ? s.lastRatingDelta
      : rating !== DEFAULT_RATING
        ? rating - DEFAULT_RATING
        : 0

  const studentName = s.settings.studentName.trim() || 'Student'
  const blobName = s.settings.blobName.trim() || 'Blob'

  return (
    <div className="profile progress">
      <div className="profile-hero" data-tier={tier} data-card={face} data-theme={s.settings.theme} data-tier-up={tierUp || undefined}>
        <div className="player-card-scene" data-tier={tier}>
          <section
            ref={cardRef}
            className={`player-card tier-${tier === 'special' ? 'top' : tier} ${tierUp ? 'tier-up' : ''}`}
            aria-label={`${blobName} player card, overall ${overall}, ${tierLabel(tier)} tier`}
            onPointerMove={isSpecial ? onPointerMove : undefined}
            onPointerLeave={isSpecial ? onPointerLeave : undefined}
          >
            {isSpecial && (
              <>
                <div className="player-card-face" aria-hidden="true" />
                <div key={`pulse-${tierUpSeq}`} className="player-card-burst-ring" aria-hidden="true" />
                <SpecialParticles particleRefs={particleRefs} haloRefs={haloRefs} />
              </>
            )}
            <div className="player-card-stage">
              <CardPattern face={face} />
              {fresh ? <strong className="player-card-ovr" aria-hidden>–</strong> : <Overall key={overall} value={overall} />}
              <div className="player-card-tier">
                <div key={`crest-${tier}-${tierUpSeq}`} className="player-card-crest">
                  <svg viewBox="0 0 100 62" fill="currentColor" aria-hidden>
                    {[1, -1].map(side => (
                      <path key={side} transform={`translate(50 0) scale(${side} 1)`}
                        d="M-4 59Q-17 61-25 53Q-14 51-4 59M-17 51Q-32 52-40 40Q-26 41-17 51M-30 39Q-44 35-48 21Q-34 26-30 39M-38 24Q-46 13-40 1Q-31 11-38 24M-35 32Q-36 18-25 13Q-24 24-35 32M-25 44Q-31 33-23 24Q-18 35-25 44M-12 52Q-23 49-21 37Q-10 42-12 52" />
                    ))}
                  </svg>
                  <TierEmblem tier={tier} />
                </div>
                {tierLabel(tier)}
              </div>
              <PosterBlob name={blobName} tierUp={tierUp} />
              {tierUp && <span key={tierUpSeq} className="player-card-event" role="status">Tier up · {tierLabel(tier)}</span>}
            </div>
            <ul className="player-card-stats" aria-label="Player stats">
              {stats.map(st => (
                <li key={st.code} title={st.detail}>
                  <b>{fresh ? '–' : st.value}</b>
                  <span>{st.code}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="profile-intro">
          <span className="label">Profile</span>
          <NameEdit name={studentName} />
          <p className="profile-sub">
            Studying with <b>{blobName}</b>. {fresh ? 'Play your first Learn level to start your rating.' : 'Play Learn levels to raise your overall rating.'}
          </p>
          {!fresh && <NextTier tier={tier} overall={overall} />}
          <CardPicker value={card} />
          <button className="cap blue profile-customise-btn" onClick={() => setCustom(true)}>
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              <path d="M3 7h3m6 0h9M3 17h9m6 0h3" />
              <circle cx="9" cy="7" r="3" />
              <circle cx="15" cy="17" r="3" />
            </svg>
            Customise {blobName}
          </button>
        </div>
      </div>

      <ParentSection />

      <dl className="stats profile-stats">
        <div>
          <dt>XP</dt>
          <dd>{s.xp ?? 0}</dd>
        </div>
        <div>
          <dt>Rating</dt>
          <dd className="profile-rating-dd">
            <span className={`rating-ink tier-${tier}`}>{rating}</span>
            <em className={`profile-delta ${lastDelta > 0 ? 'up' : lastDelta < 0 ? 'down' : ''}`}>
              {lastDelta === 0 ? '0' : formatDelta(lastDelta)}
            </em>
          </dd>
        </div>
        <div>
          <dt>Stars</dt>
          <dd>{stars}</dd>
        </div>
        <div>
          <dt>Work done this week</dt>
          <dd>{doneThisWeek}</dd>
        </div>
      </dl>

      <h2>Grades</h2>
      {advice && (
        <p className="advice">
          <b>{blobName}:</b> {advice}
        </p>
      )}
      <div className="grades">
        {s.subjects.map((sub) => (
          <GradeRow key={sub.id} sub={sub} />
        ))}
      </div>
      <p className="warn">The next mark is a guess from the trend of your last three marks, not a promise.</p>

      <MoreOptions />

      {custom && <BlobSettings onClose={() => setCustom(false)} />}
    </div>
  )
}

const CARDS: { id: CardStyle; label: string }[] = [
  { id: 'tier', label: 'Tier' },
  { id: 'ink', label: 'High contrast' },
  { id: 'biology', label: 'Biology' },
  { id: 'chemistry', label: 'Chemistry' },
  { id: 'physics', label: 'Physics' },
]

// Cards are earned: Tier from the start, a subject's card after finishing a Learn level in that subject,
// and the high contrast card at Silver.
const SUBJECT_CARD: [CardStyle, RegExp][] = [['biology', /bio/i], ['chemistry', /chem/i], ['physics', /phys/i]]
function earnedCards(s: AppState): Set<CardStyle> {
  const won = new Set<CardStyle>(['tier'])
  const played = new Set(Object.values(s.journeys ?? {}).filter((j) => j.levels.some((l) => l.done)).map((j) => s.subjects.find((x) => x.id === j.subjectId)?.name ?? ''))
  for (const [card, name] of SUBJECT_CARD) if ([...played].some((n) => name.test(n))) won.add(card)
  if (tierRank(cardTier(overallFromRating(s.rating))) >= tierRank('silver')) won.add('ink')
  return won
}

/** Card looks. The tier still shows on the card; this only changes its colours and pattern. Only earned cards show. */
function CardPicker({ value }: { value: CardStyle }) {
  const s = useAlar((x) => x)
  const won = earnedCards(s)
  const pick = (card: CardStyle) => setState((x) => ({ ...x, settings: { ...x.settings, card } }))
  const next = SUBJECT_CARD.find(([c]) => !won.has(c))
  return (
    <div className="card-pick" role="group" aria-label="Card style">
      {CARDS.filter((c) => won.has(c.id)).map((c) => (
        <button key={c.id} type="button" className={`card-swatch card-${c.id}`} aria-pressed={value === c.id} title={c.label} onClick={() => pick(c.id)}>
          <span aria-hidden />
          {c.label}
        </button>
      ))}
      {won.size < CARDS.length && <small className="card-next">{next ? `Finish a Learn level in ${next[0][0].toUpperCase() + next[0].slice(1)} to unlock its card.` : 'Reach Silver to unlock the high contrast card.'}</small>}
    </div>
  )
}

/** Tiers unlock by playing, so only the next one is shown, with how far away it is. */
function NextTier({ tier, overall }: { tier: CardTier; overall: number }) {
  const next = tiers[tierRank(tier) + 1]
  if (!next) return <p className="next-tier"><b>Top tier.</b> Keep playing to stay there.</p>
  const from = FLOOR[tier], to = FLOOR[next]
  return (
    <div className="next-tier">
      <p><b>Next: {tierLabel(next)}</b> at {to} overall. {to - overall} to go.</p>
      <span className="next-tier-bar" aria-hidden><i style={{ width: `${Math.max(4, Math.min(100, ((overall - from) / (to - from)) * 100))}%` }} /></span>
    </div>
  )
}

/** The student's display name: anything they like, kept on this device only. */
function NameEdit({ name }: { name: string }) {
  const [draft, setDraft] = useState<string | null>(null)
  if (draft === null)
    return (
      <h1 className="profile-name">
        {name}
        <button type="button" className="name-edit" onClick={() => setDraft(name)} aria-label="Change your name" title="Change your name">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4" /></svg>
        </button>
      </h1>
    )
  const save = () => {
    const v = draft.trim().slice(0, 30)
    if (v) setState((st) => ({ ...st, settings: { ...st.settings, studentName: v } }))
    setDraft(null)
  }
  return (
    <form className="name-form" onSubmit={(e) => { e.preventDefault(); save() }}>
      <input autoFocus value={draft} maxLength={30} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === 'Escape' && setDraft(null)} aria-label="Your name" />
      <button className="chip" type="submit">Save</button>
      <small>A nickname is fine. It stays on this device.</small>
    </form>
  )
}

function GradeRow({ sub }: { sub: Subject }) {
  const marks = useAlar((x) => x.marks)
    .filter((m) => m.subjectId === sub.id)
    .sort((a, b) => a.at - b.at)
  const [text, setText] = useState('')
  const next = predict(marks.map((m) => m.percent))
  const ok = !!parseMark(text)
  return (
    <section className="grade-row" style={{ ['--sub' as string]: accent(sub.color) }}>
      <h3>{sub.name}</h3>
      <div className="grade-body">
      {marks.length > 0 && next !== null && <GradeChart marks={marks} next={next} />}
      <ol>
        {marks.map((m) => (
          <li key={m.id}>
            <span>{m.label}</span>
            <b>{m.percent}%</b>
            <em className="mark-grade">{grade(m.percent)}</em>
            <button
              className="mark-x"
              onClick={() => removeMark(m.id)}
              aria-label={`Remove ${m.label} ${m.percent}%`}
            >
              ×
            </button>
          </li>
        ))}
      </ol>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (addMark(sub.id, text)) setText('')
        }}
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={marks.length ? 'Add a mark, e.g. Mock 72' : 'Your first mark, e.g. Term 1 65'}
          aria-label={`Add a ${sub.name} mark`}
        />
        <button className="chip" disabled={!ok}>
          Add
        </button>
      </form>
    </section>
  )
}

/** A subject's marks over time: a solid line through the real marks, then a dashed step to the estimated next mark.
 * Faint lines mark the grade boundaries. Only the latest mark and the estimate carry labels; every point has a tooltip. */
function GradeChart({ marks, next }: { marks: { id: string; label: string; percent: number }[]; next: number }) {
  const W = 360, H = 140, L = 38, R = 64, T = 16, B = 22
  const all = [...marks.map((m) => m.percent), next]
  const lo = Math.max(0, Math.floor((Math.min(...all) - 8) / 10) * 10)
  const x = (i: number) => L + (i * (W - L - R)) / (all.length - 1)
  const y = (p: number) => T + ((100 - p) * (H - T - B)) / (100 - lo)
  const bands = [90, 80, 70, 60, 50, 40].filter((b) => b > lo)
  const last = marks.length - 1
  const tip = (label: string, p: number) => `${label}: ${p}% (${grade(p)})`
  return (
    <svg className="grade-chart" viewBox={`0 0 ${W} ${H}`} role="img"
      aria-label={`Marks: ${marks.map((m) => `${m.label} ${m.percent}%`).join(', ')}. Estimated next: about ${next}%, grade ${grade(next)}.`}>
      {bands.map((b) => (
        <g key={b} className="grade-band">
          <line x1={L} x2={W - R + 24} y1={y(b)} y2={y(b)} />
          <text x={L - 14} y={y(b) + 3.5}>{grade(b)}</text>
        </g>
      ))}
      <path d={marks.map((m, i) => `${i ? 'L' : 'M'}${x(i)},${y(m.percent)}`).join(' ')} className="grade-line" />
      <path d={`M${x(last)},${y(marks[last].percent)} L${x(last + 1)},${y(next)}`} className="grade-line guess" />
      {marks.map((m, i) => (
        <g key={m.id}>
          <circle cx={x(i)} cy={y(m.percent)} r={4.5} className="grade-dot" />
          <circle cx={x(i)} cy={y(m.percent)} r={12} className="grade-hit"><title>{tip(m.label, m.percent)}</title></circle>
          <text x={x(i)} y={H - 6} className="grade-x">{m.label.slice(0, 10)}</text>
        </g>
      ))}
      <text x={x(last)} y={y(marks[last].percent) - 9} className="grade-val">{marks[last].percent}%</text>
      <circle cx={x(last + 1)} cy={y(next)} r={4.5} className="grade-dot guess" />
      <circle cx={x(last + 1)} cy={y(next)} r={12} className="grade-hit"><title>{tip('Estimate, about', next)}</title></circle>
      <text x={x(last + 1) + 9} y={y(next) + 4} className="grade-val guess">{`~${next}% ${grade(next)}`}</text>
      <text x={x(last + 1)} y={H - 6} className="grade-x">Next</text>
    </svg>
  )
}

const A11Y = [
  ['large', 'Large text', 'Everything bigger and easier to read.'],
  ['contrast', 'High contrast', 'Darker text and clearer edges.'],
  ['calm', 'Reduce motion', 'Blob and the app keep still.'],
] as const

/** The end of Profile: accessibility, the parent view, and credits for everything we did not make ourselves. */
/** Parent: a read-only view, and linking a parent's phone. Sits right under the profile card. */
function ParentSection() {
  // The parent view only exists through a link: create one, then open exactly what the parent sees.
  const link = useSyncExternalStore(subscribeParentLink, getParentLink)
  return (
    <section className="parent-section" aria-labelledby="parent-h">
      <h2 id="parent-h">Parent</h2>
      {link && (
        <button type="button" className="more-toggle parent" onClick={() => { location.hash = `parent=${link.code}` }}>
          <SettingIcon k="parent" /><span><b>Parent view</b><small>See what your parent sees with code {link.code}.</small></span>
          <em aria-hidden>Open</em>
        </button>
      )}
      <LinkParentBlock />
    </section>
  )
}

/** Board style: how Blob writes on boards. New writing uses it; old boards keep theirs. */
const BOARD_STYLE_CHOICES = [
  ['clean', 'Clean', 'Neat lines and a modern font, like a textbook.'],
  ['sketch', 'Sketch', 'Hand-drawn lines and handwriting, like a whiteboard.'],
  ['paper', 'Paper', 'Pencil on a lined page, like your exercise book.'],
] as const
function BoardWriting() {
  const style = useAlar((s) => s.settings.boardStyle ?? 'sketch')
  const name = useAlar((s) => s.settings.blobName) || 'Blob'
  function choose(tile: HTMLButtonElement, value: typeof style) {
    cue('pick')
    if (!still()) {
      const row = tile.parentElement!
      row.querySelector('[inert]')?.remove()
      const previous = row.querySelector<HTMLButtonElement>('[aria-pressed=true]')!
      const press = (el: Element) => move(el, [{ scale: '.965' }, { scale: '1' }], 360, 0, 'cubic-bezier(0.2, 1.15, 0.3, 1)')
      if (tile !== previous) {
        // Wipe both fills in the same direction. The clipped copies carry
        // the matching text colour right up to the moving edge.
        const across = tile.offsetTop === previous.offsetTop
        const forward = across ? tile.offsetLeft > previous.offsetLeft : tile.offsetTop > previous.offsetTop
        const edge = across ? forward ? '0 0 0 100%' : '0 100% 0 0' : forward ? '100% 0 0 0' : '0 0 100% 0'
        const copy = row.cloneNode(true) as HTMLElement
        copy.inert = true
        copy.setAttribute('aria-hidden', 'true')
        Object.assign(copy.style, { position: 'absolute', inset: '0', pointerEvents: 'none' })
        row.append(copy)
        press(copy.querySelector('[aria-pressed=false]')!)
        const wipes = Array.from(copy.children, button =>
          move(button, [{ clipPath: 'inset(0 0 0 0)' }, { clipPath: `inset(${edge})` }], 290, 0, undefined, 'forwards'))
        wipes[0].oncancel = wipes[0].onfinish = () => copy.remove()
      }
      press(tile)
    }
    setState(s => ({ ...s, settings: { ...s.settings, boardStyle: value } }))
  }
  return (
    <div className="board-writing" role="group" aria-labelledby="board-style-h">
      <b id="board-style-h">Board style</b><small>How {name} writes and draws on your boards. Old boards keep their look.</small>
      <div className="board-writing-row" onPointerDownCapture={holdPosition}>
        {BOARD_STYLE_CHOICES.map(([value, title, note]) => (
          <button key={value} type="button" className={`board-style-${value}`} aria-pressed={style === value}
            onClick={e => choose(e.currentTarget, value)}><b>{title}</b><small>{note}</small></button>
        ))}
      </div>
    </div>
  )
}

const SETTING_ICONS: Record<string, string> = {
  dark: 'M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z',
  large: 'M4 19l5-14 5 14M6 14h6M15 19l3-8 3 8M16 16.5h4',
  contrast: 'M12 3a9 9 0 100 18zM12 3a9 9 0 010 18',
  calm: 'M9 6v12M15 6v12',
  parent: 'M9 11a3 3 0 100-6 3 3 0 000 6zM3 20a6 6 0 0112 0M17 11a2.5 2.5 0 100-5M21 20a5 5 0 00-4-4.9',
}
function SettingIcon({ k }: { k: string }) {
  return (
    <span className="setting-icon" aria-hidden>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d={SETTING_ICONS[k]} /></svg>
    </span>
  )
}

function MoreOptions() {
  const a11y = useAlar((s) => s.settings.a11y) ?? {}
  const dark = useAlar((s) => !!s.settings.dark)
  const flip = (k: (typeof A11Y)[number][0]) =>
    setState((s) => ({ ...s, settings: { ...s.settings, a11y: { ...s.settings.a11y, [k]: !s.settings.a11y?.[k] } } }))
  const flipDark = () => setState((s) => ({ ...s, settings: { ...s.settings, dark: !s.settings.dark } }))
  return (
    <section className="more-options" aria-labelledby="more-options-h">
      <h2 id="more-options-h">Settings</h2>
      <div className="more-grid">
        <button type="button" className={`more-toggle ${dark ? 'on' : ''}`} aria-pressed={dark} onClick={flipDark}>
          <SettingIcon k="dark" /><span><b>Dark mode</b><small>Soft dark pages and panels.</small></span>
          <i aria-hidden />
        </button>
        {A11Y.map(([k, title, note]) => (
          <button key={k} type="button" className={`more-toggle ${a11y[k] ? 'on' : ''}`} aria-pressed={!!a11y[k]} onClick={() => flip(k)}>
            <SettingIcon k={k} /><span><b>{title}</b><small>{note}</small></span>
            <i aria-hidden />
          </button>
        ))}
      </div>
      <BoardWriting />
      <details className="credits">
        <summary>Credits and how we used AI</summary>
        <p>Alar was built by team ARIS for the GlenTech Summit I AI Hackathon. The student in the app is sample data.</p>
        <h3>AI inside Alar</h3>
        <ul>
          <li>Blob's answers and plans: DeepSeek V4.1 Flash, with Google Gemma as backup, through OpenRouter; free models on NVIDIA (GLM and Qwen) are the last backup. When the AI is offline, Blob uses simple rules that still react to what you type.</li>
          <li>Drawings on the board and reading your handwriting: Google Gemini 3.5 Flash Lite and Gemini 3.5 Flash. Scanned pages: Baidu Qianfan OCR first.</li>
          <li>Calls with Blob: Google Gemini 3.1 Flash Live.</li>
          <li>Hard quizzes for Learn (laptop version): OpenAI Codex reads each source you add and writes the questions; DeepSeek takes over if Codex is busy, and on the website.</li>
          <li>Parent chat: free Google Gemma models through OpenRouter first, DeepSeek only if they are busy.</li>
          <li>Pictures in explanations, only when you ask for one: Google Gemini 3.1 Flash Lite Image through the Gemini API command line.</li>
          <li>Blob's voice: Fish Audio S3 and Kokoro (board), ElevenLabs voice Jessica (game cheers). Listening uses your browser's speech recognition.</li>
          <li>AI can make mistakes. Check important answers.</li>
        </ul>
        <h3>AI tools we built with</h3>
        <ul>
          <li>Claude Code (Anthropic), Codex (OpenAI) and Antigravity (Google) helped write and check the code. We planned the product, made the design decisions and tested everything ourselves.</li>
        </ul>
        <h3>Code, fonts and libraries</h3>
        <ul>
          <li>Excalidraw (MIT) for the board, with its Nunito, Excalifont and Xiaolai fonts (SIL Open Font License).</li>
          <li>BlockNote (MPL 2.0) for notes pages.</li>
          <li>React and React DOM (MIT), Vite (MIT), PDF.js (Apache 2.0) to read PDFs, KaTeX (MIT) for maths, math.js (Apache 2.0) to check sums, chrono-node (MIT) to read dates.</li>
          <li>Space Grotesk and Caveat fonts from Google Fonts (SIL Open Font License).</li>
          <li>three.js (MIT) for 3D models and graphs.</li>
          <li>Sounds: Interface Sounds by Kenney (CC0); pencil sounds from "Writing Scribbles" by Wandering Door Games (CC BY-SA 4.0, OpenGameArt).</li>
        </ul>
      </details>
    </section>
  )
}

function LinkParentBlock() {
  const link = useSyncExternalStore(subscribeParentLink, getParentLink)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  const shareUrl = link ? parentShareUrl(link.code) : ''
  const qr = useMemo(() => (shareUrl ? qrSvgData(shareUrl) : null), [shareUrl])
  const pad = 4

  const makeLink = async () => {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await createParentLink(getState())
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create parent link.')
    } finally {
      setBusy(false)
    }
  }

  const removeLink = async () => {
    if (!link || busy) return
    setBusy(true)
    setError('')
    try {
      await unlinkParent(link)
    } finally {
      setBusy(false)
    }
  }

  const copyUrl = async () => {
    if (!shareUrl) return
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      /* ignore clipboard refusal */
    }
  }

  return (
    <div className="parent-link-block" aria-labelledby="link-parent-h">
      <div className="parent-link-head">
        <div>
          <h3 id="link-parent-h">Link a parent</h3>
          <p>Share marks, deadlines and study hours on a parent&apos;s phone. Notes and boards stay private.</p>
        </div>
        {!link && (
          <button type="button" className="parent-link-btn" onClick={() => void makeLink()} disabled={busy}>
            {busy ? 'Creating...' : 'Create link'}
          </button>
        )}
      </div>

      {link && qr && (
        <div className="parent-link-body">
          <div className="parent-link-qr">
            <svg
              viewBox={`${-pad} ${-pad} ${qr.size + pad * 2} ${qr.size + pad * 2}`}
              role="img"
              aria-label={`QR code for parent code ${link.code}`}
            >
              <rect x={-pad} y={-pad} width={qr.size + pad * 2} height={qr.size + pad * 2} fill="#ffffff" />
              <path d={qr.path} fill="#000000" shapeRendering="crispEdges" />
            </svg>
          </div>
          <div className="parent-link-info">
            <span className="parent-link-kicker">Parent code</span>
            <strong className="parent-link-code">{link.code}</strong>
            <p className="parent-link-addr">
              Scan with a phone camera, or open <strong>{parentAddressLabel()}</strong> and choose &ldquo;I&apos;m a parent&rdquo;.
            </p>
            <div className="parent-link-actions">
              <button type="button" className="parent-link-btn ghost" onClick={() => void copyUrl()}>
                {copied ? 'Copied' : 'Copy link'}
              </button>
              <button type="button" className="parent-link-btn danger" onClick={() => void removeLink()} disabled={busy}>
                Unlink
              </button>
            </div>
          </div>
        </div>
      )}

      {error && <p className="parent-link-err" role="alert">{error}</p>}
    </div>
  )
}
