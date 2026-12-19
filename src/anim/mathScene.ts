import type { BufferGeometry, Material, OrthographicCamera, Vector3 } from 'three'
import { colors3d, type Model3d, type Range3d } from '../lib/model3d'
import { sampleCurve, sampleSurface } from '../lib/plot3d'
import { INKS, TINTS } from '../lib/sketch'
import { isPaper, PENCIL, YOU_INK } from './boardHand'
import { drawn, sketchLines } from './pencil3d'

type Three = typeof import('three')
type Color = keyof typeof colors3d
type Rect = { x: number; y: number; w: number; h: number }

export function modelInk(color: Color, dark: boolean) {
  if (color === 'white' || color === 'black') return dark ? TINTS.black : INKS.black
  if (color === 'blue' && isPaper()) return dark ? '#c5c2bd' : PENCIL
  if (color === 'grey') return dark ? colors3d.grey : YOU_INK
  return (dark ? TINTS : INKS)[color] ?? colors3d[color]
}

/** All graph coordinates stay in the same right-handed frame. The viewer orients z upwards. */
export function mathScene(T: Three, model: Model3d, stage: HTMLElement) {
  if (!(model.axes || model.surfaces || model.curves || model.vectors || model.points)) return
  const root = new T.Group()
  const range: Range3d = model.axes && model.axes !== true ? model.axes.range : [-5, 5]
  const [lo, hi] = range, span = hi - lo
  const zero = T.MathUtils.clamp(0, lo, hi)
  const origin = new T.Vector3(zero, zero, zero)
  const strokes: Vector3[] = []
  const theme: ((dark: boolean) => void)[] = []
  const axis = new T.MeshBasicMaterial()
  const tick = new T.LineBasicMaterial()
  const hidden = new T.LineDashedMaterial({
    dashSize: span * .012, gapSize: span * .012, depthFunc: T.GreaterDepth, depthWrite: false,
  })
  theme.push(dark => {
    axis.color.set(modelInk('black', dark))
    tick.color.copy(axis.color)
    hidden.color.set(modelInk('grey', dark))
  })
  const sweeps: BufferGeometry[] = []
  const symbols: { at: Vector3; el: HTMLSpanElement; kind: string; w: number; h: number }[] = []
  function label(at: Vector3, text: string, kind: 'letter' | 'tick' | 'name') {
    if (!text) return
    const el = document.createElement('span')
    el.className = 'model-label plot-' + kind
    el.textContent = text
    el.style.visibility = 'hidden'
    stage.append(el)
    symbols.push({ at, el, kind, w: 0, h: 0 })
  }
  function geometry(values: number[]) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(values, 3))
    return geo
  }
  function solid(color: Color) {
    const mat = new T.MeshBasicMaterial()
    theme.push(dark => mat.color.set(modelInk(color, dark)))
    return mat
  }

  for (const surface of model.surfaces ?? []) {
    const { triangles, ink } = sampleSurface(surface, range)
    if (!triangles.length) continue
    const fill = new T.MeshBasicMaterial({
      side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
    })
    const grid = new T.LineBasicMaterial({ transparent: true, opacity: .9, depthWrite: false })
    const grid2 = new T.LineBasicMaterial({ transparent: true, opacity: .28, depthWrite: false })
    theme.push(dark => {
      const color = surface.color === 'blue' && isPaper() ? 'black' : surface.color
      // Graphite lines; the colour lives in the wash.
      grid.color.set(dark ? '#d6d3ce' : PENCIL)
      grid2.color.copy(grid.color)
      fill.color.set(TINTS[color] ?? TINTS.black)
      if (dark) fill.color.multiplyScalar(.14)
    })
    // Grid lines drawn twice by a loose hand, the second pass fainter.
    const lines = geometry(ink)
    const g1 = sketchLines(T, lines, span * .003, 1, span * .12), g2 = sketchLines(T, lines, span * .004, 3.3, span * .12)
    sweeps.push(g1, g2)
    root.add(new T.Mesh(geometry(triangles), fill), new T.LineSegments(g1, grid), new T.LineSegments(g2, grid2))
    lines.dispose()
  }

  for (const curve of model.curves ?? []) {
    const paths = sampleCurve(curve, range)
    if (!paths.length) continue
    const material = solid(curve.color)
    const cap = new T.SphereGeometry(span * .009, 12, 8)
    for (const path of paths) {
      const samples = path.map(p => new T.Vector3(...p))
      const line = new T.CatmullRomCurve3(samples)
      root.add(new T.Mesh(new T.TubeGeometry(line, Math.max(2, path.length - 1), span * .009, 10), material))
      for (let i = 0; i < samples.length; i += 3) strokes.push(samples[i])
      for (const at of [samples[0], samples[samples.length - 1]]) {
        const dot = new T.Mesh(cap, material)
        dot.position.copy(at)
        root.add(dot)
      }
    }
  }

  function arrow(start: Vector3, end: Vector3, material: Material, size: number) {
    const direction = end.clone().sub(start)
    const length = direction.length()
    const tip = Math.min(length * .32, size * 6)
    direction.normalize()
    const shaft = new T.Mesh(new T.CylinderGeometry(size, size, length - tip, 12), material)
    shaft.position.copy(start).addScaledVector(direction, (length - tip) / 2)
    shaft.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), direction)
    const head = new T.Mesh(new T.ConeGeometry(size * 2.8, tip, 20), material)
    head.position.copy(end).addScaledVector(direction, -tip / 2)
    head.quaternion.copy(shaft.quaternion)
    // Paint solid axes after the dashed portions hidden behind the surface.
    if (material === axis) shaft.renderOrder = head.renderOrder = 3
    root.add(shaft, head)
  }

  const ticks: number[] = [], axes: number[] = []
  const base = 10 ** Math.floor(Math.log10(span / 6))
  const step = base * ([1, 2, 5, 10].find(n => n * base >= span / 8) ?? 10)
  for (let i = 0; i < 3; i++) {
    const along = (value: number) => origin.clone().setComponent(i, value)
    const start = along(lo), end = along(hi + span * .038)
    arrow(start, end, axis, span * .0038)
    axes.push(...start.toArray(), ...end.toArray())
    label(end, 'xyz'[i], 'letter')
    const low = Math.ceil(lo / step), high = Math.floor(hi / step)
    for (let k = low; k <= high; k++) {
      const value = k * step
      if (Math.abs(value - zero) < step * .01) continue
      const p = along(value)
      const perp = i === 2 ? 0 : 2
      const tickSize = span * .016
      ticks.push(...p.clone().setComponent(perp, zero - tickSize).toArray(),
        ...p.clone().setComponent(perp, zero + tickSize).toArray())
      if (k === low || k === high) label(p, String(+value.toPrecision(5)).replace('-', '−'), 'tick')
    }
  }
  const marks = new T.LineSegments(geometry(ticks), tick)
  marks.renderOrder = 3
  root.add(marks)
  const behind = new T.LineSegments(geometry(axes), hidden)
  behind.computeLineDistances()
  behind.renderOrder = 2
  root.add(behind)
  for (const vector of model.vectors ?? []) {
    const start = new T.Vector3(...vector.from), end = new T.Vector3(...vector.to)
    arrow(start, end, solid(vector.color), span * .009)
    for (let i = 0; i <= 48; i++) strokes.push(start.clone().lerp(end, i / 48))
    label(end, vector.label, 'name')
  }
  for (const point of model.points ?? []) {
    const dot = new T.Mesh(new T.SphereGeometry(span * .017, 20, 12), axis)
    dot.position.set(...point.at)
    root.add(dot)
    strokes.push(dot.position)
    label(dot.position, point.label, 'name')
  }

  const priority: Record<string, number> = { letter: 0, name: 1, tick: 2 }
  symbols.sort((a, b) => priority[a.kind] - priority[b.kind])
  const v = new T.Vector3(), o = new T.Vector3()
  const projected = strokes.map(() => new T.Vector2())
  function project(camera: OrthographicCamera, width: number, height: number, taken: Rect[]) {
    o.copy(origin).applyMatrix4(root.matrixWorld).project(camera)
    for (let i = 0; i < strokes.length; i++) {
      v.copy(strokes[i]).applyMatrix4(root.matrixWorld).project(camera)
      projected[i].set((v.x + 1) * width / 2, (1 - v.y) * height / 2)
    }
    for (const { at, el, kind, w, h } of symbols) {
      v.copy(at).applyMatrix4(root.matrixWorld).project(camera)
      const x = (v.x + 1) * width / 2, y = (1 - v.y) * height / 2
      const angle = Math.atan2((o.y - v.y) * height, (v.x - o.x) * width)
      const angles = kind === 'tick' ? [Math.PI / 2, -Math.PI / 2] : [0, 1.2, -1.2, 2.4, -2.4]
      let show = false
      // Prefer a clear spot off the curve. Keep letters and named points even in a dense plot.
      const attempts = angles.length * (kind === 'tick' ? 1 : 2)
      if (root.scale.x > .9) for (let i = 0; i < attempts; i++) {
        const a = angles[i % angles.length]
        const left = x + (w / 2 + 6) * Math.cos(angle + a) - w / 2
        const top = y + (h / 2 + 5) * Math.sin(angle + a) - h / 2
        if (left < 1 || top < 1 || left + w >= width || top + h >= height) continue
        if (taken.some(b => left < b.x + b.w + 2 && left + w + 2 > b.x && top < b.y + b.h + 2 && top + h + 2 > b.y)) continue
        if (i < angles.length && projected.some(p => p.x > left - 4 && p.x < left + w + 4 && p.y > top - 4 && p.y < top + h + 4)) continue
        taken.push({ x: left, y: top, w, h })
        el.style.transform = `translate(${left}px,${top}px)`
        show = true
        break
      }
      el.style.visibility = show ? 'visible' : 'hidden'
    }
  }
  return {
    root, project,
    reveal: (t: number) => sweeps.forEach(g => drawn(g, t)),
    preferences: (dark: boolean) => theme.forEach(set => set(dark)),
    measure() {
      for (const s of symbols) { s.w = s.el.offsetWidth; s.h = s.el.offsetHeight }
    },
    dispose() {
      const materials = new Set<Material>()
      const geometries = new Set<InstanceType<Three['BufferGeometry']>>()
      root.traverse(obj => {
        if (obj instanceof T.Mesh || obj instanceof T.LineSegments) {
          geometries.add(obj.geometry)
          materials.add(obj.material)
        }
      })
      geometries.forEach(geo => geo.dispose())
      materials.forEach(mat => mat.dispose())
      symbols.forEach(s => s.el.remove())
    },
  }
}
