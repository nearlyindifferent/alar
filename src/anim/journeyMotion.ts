import { useLayoutEffect, useRef } from 'react'
import type { LevelFinishResult } from '../lib/journey'
import { offset, play, reduced } from './motion'

type Moment = {
  view: string
  picked: number | null
  combo: number
  unlocked: boolean
  result: LevelFinishResult | null
}
type Animate = (el: Element, frames: Keyframe[], duration: number, delay?: number, easing?: string) => Animation

function pop(animate: Animate, el: Element, peak: number, delay = 0) {
  animate(el, [
    { transform: 'none' },
    { transform: `scale(${peak})`, offset: .64 },
    { transform: 'none' },
  ], 680, delay)
}

function particle(host: Element, className = 'journey-particle') {
  const piece = document.createElement('i')
  piece.className = className
  piece.setAttribute('aria-hidden', 'true')
  host.append(piece)
  return piece
}

function burst(animate: Animate, host: Element, delay: number, answer = false) {
  const count = answer ? 10 : 7
  for (let i = 0; i < count; i++) {
    const piece = particle(host)
    const angle = 2 * Math.PI * i / count - .25
    const reach = (answer ? 50 : 30) + (i % 3) * 4
    const x = Math.cos(angle) * reach, y = Math.sin(angle) * reach * (answer ? .7 : 1)
    const at = (t: number, drop: number, scale: number) =>
      `translate(${x * t}px, ${y * t + drop}px) rotate(${angle + 1.57}rad) scale(${scale})`
    animate(piece, [
      { transform: at(.15, 0, .4), opacity: 0 },
      { transform: at(.65, -4, 1), opacity: 1, offset: .52 },
      { transform: at(.93, 0, .9), opacity: .9, offset: .83 },
      { transform: at(1, 9, .3), opacity: 0 },
    ], 900, delay + i % 3 * 30).onfinish = () => piece.remove()
  }
}

function answerMotion(root: Element, animate: Animate, combo: number) {
  animate(root.querySelector('.journey-shine')!, [
    { transform: 'translateX(-100%) skewX(-25deg)', opacity: 0 },
    { opacity: .52, offset: .52 },
    { transform: 'translateX(840%) skewX(-25deg)', opacity: 0 },
  ], 820, 90, 'ease-in-out')

  const wrong = root.querySelector('.journey-opt.wrong')
  if (wrong) {
    animate(wrong, [0, -5, 4, -2, 0].map(x => ({
      transform: `translateX(${x}px)`, easing: 'ease-in-out',
    })), 640, 0, 'linear')
    root.querySelectorAll('.journey-break svg').forEach((half, i) => {
      const side = i ? 1 : -1
      animate(half, [
        { transform: 'none', opacity: 1, easing: 'ease-out' },
        { transform: `translate(${side * 3}px,-4px) rotate(${side * 14}deg)`, opacity: 1, offset: .32, easing: 'ease-in' },
        { transform: `translate(${side * 9}px,32px) rotate(${side * 48}deg)`, opacity: 0 },
      ], 870, 80 + i * 45, 'linear')
    })
    return
  }

  const option = root.querySelector('.journey-opt.right')!
  pop(animate, option, 1.024)
  burst(animate, option, 100, true)
  const gain = option.querySelector('.journey-gain')
  if (!gain) return // No XP or combo in the warm-up.
  animate(gain, [
    { transform: 'translate(50%, 0) scale(.8)', opacity: 0 },
    { transform: 'translate(50%, -22px)', opacity: 1, offset: .34 },
    { transform: 'translate(50%, -42px)', opacity: 1, offset: .73 },
    { transform: 'translate(50%, -62px)', opacity: 0 },
  ], 1350, 100, 'ease-out')
  pop(animate, root.querySelector('.journey-combo')!, combo === 5 ? 1.21 : combo === 3 ? 1.15 : 1.08, 220)
}

function awardStars(root: Element, animate: Animate) {
  // Give just the first happy hop a little extra lift. LiquidBlob handles
  // the anticipation and landing, with its feet off the ground from 310–850ms.
  animate(root.querySelector('.learn-blob')!, [
    { transform: 'none', easing: 'ease-out' },
    { transform: 'translateY(-12px)', offset: .5, easing: 'ease-in' },
    { transform: 'none' },
  ], 540, 310, 'linear')
  root.querySelectorAll('.journey-stars.big .on').forEach((star, i) => {
    const delay = 280 + i * 420
    animate(star, [
      { fillOpacity: 0, color: 'var(--line)', transform: 'scale(1)' },
      { fillOpacity: 1, color: 'var(--accent)', transform: 'scale(1.3)', offset: .63 },
      { fillOpacity: 1, color: 'var(--accent)', transform: 'scale(1)' },
    ], 720, delay)
    burst(animate, star.parentElement!, delay + 105)
  })
}

function unlock(root: Element, animate: Animate) {
  const lock = root.querySelector('.journey-falling-lock')
  if (!lock) return
  const node = lock.closest('.journey-node')!
  const previous = node.previousElementSibling!
  const start = previous.querySelector('.journey-badge')!
  const blob = node.querySelector('.journey-blob')!
  const from = offset(start.getBoundingClientRect(), blob.getBoundingClientRect())
  animate(blob, [
    { transform: from },
    { transform: `${from} scale(1.09,.89)`, offset: .16, easing: 'ease-in-out' },
    { transform: 'translate(-11px, -38px) rotate(-8deg)', offset: .57, easing: 'ease-out' },
    { transform: 'translate(0, 2px) scale(1.08,.91)', offset: .84 },
    { transform: 'none' },
  ], 1220, 80, 'linear')
  animate(start, [{ transform: 'scale(.4)', opacity: 0 }, { transform: 'none', opacity: 1 }], 520, 740)
  animate(previous.querySelector('.journey-connector')!, [
    { transform: 'scaleY(0)', transformOrigin: 'top' },
    { transform: 'scaleY(1)', transformOrigin: 'top' },
  ], 760, 630)
  animate(node.querySelector('.journey-node-sub')!, [
    { transform: 'translateY(4px)', opacity: 0 }, { transform: 'none', opacity: 1 },
  ], 480, 1100)
  animate(node.querySelector('.journey-node-btn')!, [
    { background: 'var(--paper-2)', borderColor: 'var(--line)', transform: 'scale(.985)' },
    { transform: 'scale(1.012)', offset: .68 },
    { background: 'var(--accent-soft)', borderColor: 'var(--accent)', transform: 'scale(1)' },
  ], 900, 820)
  animate(node.querySelector('.journey-badge')!, [
    { background: 'var(--paper)', borderColor: 'var(--line)' },
    { background: 'var(--accent)', borderColor: 'var(--accent)' },
  ], 480, 1040)
  animate(lock, [
    { transform: 'none', opacity: 1, easing: 'ease-out' },
    { transform: 'translate(-19px,-7px) rotate(-18deg)', opacity: 1, offset: .35, easing: 'ease-in' },
    { transform: 'translate(-25px,17px) rotate(-45deg)', opacity: .9, offset: .75 },
    { transform: 'translate(-28px,48px) rotate(-62deg)', opacity: 0 },
  ], 900, 820, 'linear')
  animate(node.querySelector('.journey-badge-face')!, [
    { transform: 'scale(.35)', opacity: 0 },
    { transform: 'scale(1.18)', opacity: 1, offset: .68 },
    { transform: 'scale(1)', opacity: 1 },
  ], 640, 1110)
}

function confetti(root: Element, animate: Animate) {
  const layer = root.querySelector('.journey-confetti')!
  const floor = layer.clientHeight - 16
  const count = layer.clientWidth < 480 ? 26 : 40
  for (let i = 0; i < count; i++) {
    const piece = particle(layer, 'journey-ribbon' + (i % 3 === 0 ? ' dot' : i % 4 === 0 ? ' short' : ''))
    // Leave the middle clear for the numbers and the buttons.
    const side = i % 2 ? 1 : -1
    piece.style.left = `${50 + side * (16 + (i + Math.random()) / count * 32)}%`
    const drift = (Math.random() - .5) * 48
    const turn = side * (200 + Math.random() * 300)
    const y = floor - Math.random() * 18
    const pose = (x: number, height: number, spin: number) =>
      `translate(${x}px,${height}px) rotate(${spin * turn}deg)`
    animate(piece, [
      { transform: pose(0, -16, 0), opacity: 0 },
      { transform: pose(drift, y * .18, .24), opacity: .95, offset: .19 },
      { transform: pose(-drift, y * .52, .6), opacity: .85, offset: .45 },
      { transform: pose(drift, y, 1), opacity: .8, offset: .79 },
      { transform: pose(drift + side * 3, y - 5, 1.02), opacity: .7, offset: .84 },
      { transform: pose(drift + side * 5, y, 1.04), opacity: 0 },
    ], 2500 + Math.random() * 900, Math.random() * 760, 'linear').onfinish = () => piece.remove()
  }
}

function countRating(root: Element, animate: Animate, result: LevelFinishResult) {
  const label = root.querySelector('.journey-rating')!
  // The destination shows the cumulative chapter change alongside the rating.
  const delta = result.journey.ratingDelta
  const start = performance.now() + 620
  let frame = 0
  function tick() {
    const t = Math.max(0, Math.min(1, (performance.now() - start) / 1320))
    label.textContent = String(result.rating - Math.round(delta * (1 - t) ** 2))
    if (t < 1) frame = requestAnimationFrame(tick)
  }
  tick()
  animate(root.querySelector('.journey-delta')!, [
    { opacity: 0, transform: 'translateY(6px) scale(.8)' },
    { opacity: 1, transform: 'scale(1.23)', offset: .66 },
    { opacity: 1, transform: 'none' },
  ], 720, 1830)
  return () => {
    cancelAnimationFrame(frame)
    label.textContent = String(result.rating)
  }
}

export function useJourneyMotion({ view, picked, combo, unlocked, result }: Moment) {
  const screen = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const root = screen.current!
    if ((view === 'play' || view === 'warm-up') && picked !== null) return
    root.scrollTop = 0
    if (view === 'path' && unlocked) {
      const node = root.querySelector('.journey-node.current')
      // Leave room for the floating Ask bar and, on the last step, Play.
      const target = node?.nextElementSibling ? node : root.querySelector('.journey-actions')
      if (target) root.scrollTop = Math.max(0, target.getBoundingClientRect().bottom - root.getBoundingClientRect().bottom + 112)
    }
  }, [view, picked, unlocked])

  useLayoutEffect(() => {
    if (reduced()) return
    const root = screen.current!
    const animations: Animation[] = []
    const animate: Animate = (el, frames, duration, delay, easing) => {
      const motion = play(el, frames, duration, delay)
      if (easing) motion.effect?.updateTiming({ easing })
      animations.push(motion)
      return motion
    }
    let stopCount: (() => void) | undefined
    if ((view === 'play' || view === 'warm-up') && picked !== null && picked >= 0) answerMotion(root, animate, combo)
    if (view === 'path' && unlocked) unlock(root, animate)
    if ((view === 'level-done' || view === 'destination') && result?.passed) {
      awardStars(root, animate)
      if (view === 'destination') {
        confetti(root, animate)
        stopCount = countRating(root, animate, result)
      }
    }
    if (!animations.length) return
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    function stop() {
      media.removeEventListener('change', stop)
      animations.forEach(a => a.cancel())
      root.querySelectorAll('.journey-particle, .journey-ribbon').forEach(piece => piece.remove())
      stopCount?.()
    }
    media.addEventListener('change', stop)
    return stop
  }, [view, picked, combo, unlocked, result])
  return screen
}
