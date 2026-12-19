import type { BufferGeometry, Mesh, ShaderMaterial } from 'three'
import { colors3d, type Model3d } from '../lib/model3d'
import { smooth, spring } from './Gooey'
import { reduced } from './motion'
import { mathScene } from './mathScene'
import { PENCIL } from './boardHand'
import { drawn, fuzz, sketchLines, washMaterial } from './pencil3d'

type Three = typeof import('three')
type Part = Model3d['parts'][number]

function geometry(T: Three, { shape, size: [a, b, c] }: Part) {
  switch (shape) {
    case 'sphere': return new T.SphereGeometry(a, 48, 32)
    case 'box': return new T.BoxGeometry(a, b, c)
    case 'cone': return new T.ConeGeometry(a, b, 48)
    case 'cylinder': return new T.CylinderGeometry(a, a, b, 48)
    case 'capsule': return new T.CapsuleGeometry(a, b, 12, 32)
    case 'torus': return new T.TorusGeometry(a, b, 24, 64)
  }
}

export function mountModel(T: Three, stage: HTMLElement, model: Model3d) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true })
  const ring = stage.querySelector<HTMLElement>('.model-ring')!
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, .1, 200)
  camera.position.z = 80
  const pivot = new T.Group(), group = new T.Group()
  scene.add(pivot)
  pivot.add(group)
  const outline = new T.MeshBasicMaterial({ side: T.BackSide, transparent: true })
  // Pencil: a firm pass, a fainter second pass, and dashed construction lines for the far edges.
  const edges = new T.LineBasicMaterial({ transparent: true, opacity: .9, depthWrite: false })
  const second = new T.LineBasicMaterial({ transparent: true, opacity: .38, depthWrite: false })
  const far = new T.LineDashedMaterial({ transparent: true, opacity: .5, depthFunc: T.GreaterDepth, depthWrite: false })
  const materials = new Map<string, ShaderMaterial>()
  const passes: BufferGeometry[] = []
  const edgeParts: { mesh: Mesh; lines: BufferGeometry }[] = []
  const geometries = new Set<BufferGeometry>()
  const pieces: { mesh: Mesh; grow: ReturnType<typeof spring>; delay: number }[] = []
  const labels: { mesh: Mesh; el: HTMLSpanElement; width: number; height: number }[] = []
  const interval = Math.min(.065, .48 / model.parts.length)
  stage.append(renderer.domElement)

  function add(geo: BufferGeometry, color: Part['color'], delay: number, shape?: Part['shape']) {
    let material = materials.get(color)
    if (!material) {
      material = washMaterial(T)
      materials.set(color, material)
    }
    geometries.add(geo)
    const mesh = new T.Mesh(geo, material)
    geo.computeBoundingSphere()
    group.add(mesh)
    pieces.push({ mesh, grow: spring(), delay })
    if (shape === 'box' || shape === 'cylinder' || shape === 'cone') {
      const lines = new T.EdgesGeometry(geo, 25)
      geometries.add(lines)
      edgeParts.push({ mesh, lines })
    }
    return mesh
  }

  model.parts.forEach((part, i) => {
    const mesh = add(geometry(T, part), part.color, interval * i, part.shape)
    mesh.position.set(...part.at)
    const [x, y, z] = part.rotate.map(T.MathUtils.degToRad)
    mesh.rotation.set(x, y, z)
    if (part.label) {
      const el = document.createElement('span')
      el.className = 'model-label'
      el.textContent = part.label
      el.style.visibility = 'hidden'
      stage.append(el)
      labels.push({ mesh, el, width: 0, height: 0 })
    }
  })
  const up = new T.Vector3(0, 1, 0)
  model.links.forEach(({ from, to, radius, color }, i) => {
    const start = new T.Vector3(...from), end = new T.Vector3(...to)
    const direction = end.clone().sub(start)
    const mesh = add(new T.CylinderGeometry(radius, radius, direction.length(), 24), color,
      Math.min(.48, interval * (i + .5)))
    mesh.position.lerpVectors(start, end, .5)
    mesh.quaternion.setFromUnitVectors(up, direction.normalize())
  })

  const plot = mathScene(T, model, stage)
  if (plot) group.add(plot.root)
  const growPlot = spring()
  // Fit a sphere around the actual vertices so no corner clips as the model turns.
  const center = new T.Box3().setFromObject(group, true).getCenter(new T.Vector3())
  group.position.copy(center).negate()
  let radius = 0
  const v = new T.Vector3()
  group.traverse(mesh => {
    if (!(mesh instanceof T.Mesh || mesh instanceof T.LineSegments)) return
    const pos = mesh.geometry.getAttribute('position')
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld)
      radius = Math.max(radius, v.distanceTo(center))
    }
  })

  // Back faces just outside the solid give smooth objects a continuous ink silhouette. The hull is
  // nudged by a smooth wobble, so the line swells and thins a little like pencil pressure.
  const stroke = radius * .008, shake = stroke * .75
  const hull = (geo: BufferGeometry, seed: number) => {
    const g = fuzz(geo, shake, seed)
    geometries.add(g)
    return g
  }
  pieces.forEach(({ mesh }, i) => {
    const part = model.parts[i]
    const seed = i * 1.7 + 1
    if (part?.shape === 'torus') {
      const [ring, tube] = part.size
      mesh.add(new T.Mesh(hull(new T.TorusGeometry(ring, tube + stroke, 24, 64), seed), outline))
    } else if (part?.shape === 'cone') {
      // Scaling a cone about its centre alone leaves almost no ink at its tip.
      const [base, height] = part.size
      const extra = Math.min(4, height / base) * stroke
      const skin = new T.Mesh(hull(new T.ConeGeometry(base + stroke, height + extra + stroke, 48), seed), outline)
      skin.position.y = (extra - stroke) / 2
      mesh.add(skin)
    } else {
      const skin = new T.Mesh(hull(mesh.geometry, seed), outline)
      mesh.geometry.computeBoundingBox()
      const size = mesh.geometry.boundingBox!.getSize(new T.Vector3())
      skin.scale.set(1 + 2 * stroke / size.x, 1 + 2 * stroke / size.y, 1 + 2 * stroke / size.z)
      mesh.add(skin)
    }
  })
  // Feature edges: two loose passes with overshoot, plus the hidden ones as faint dashes.
  const piece = radius * .3
  for (const [n, { mesh, lines }] of edgeParts.entries()) {
    const a = sketchLines(T, lines, stroke * 1.2, n * 3.1 + .5, piece)
    const b = sketchLines(T, lines, stroke * 1.6, n * 3.1 + 2.2, piece)
    const dashed = new T.LineSegments(lines, far)
    dashed.computeLineDistances()
    dashed.renderOrder = 2
    geometries.add(a)
    geometries.add(b)
    passes.push(a, b)
    mesh.add(new T.LineSegments(a, edges), new T.LineSegments(b, second), dashed)
  }
  far.dashSize = far.gapSize = radius * .035

  let width = 0, height = 0, pixels = 0, zoom = 1
  function fit() {
    pixels = Math.min(width, height) * (plot ? .435 : .4) * zoom / radius
    camera.right = width / (2 * pixels)
    camera.top = height / (2 * pixels)
    camera.left = -camera.right
    camera.bottom = -camera.top
    camera.updateProjectionMatrix()
  }
  function resize() {
    width = Math.max(1, stage.clientWidth)
    height = Math.max(1, stage.clientHeight)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    materials.forEach(m => { m.uniforms.px.value = renderer.getPixelRatio() })
    renderer.setSize(width, height, false)
    fit()
    plot?.measure()
    for (const label of labels) {
      label.width = label.el.offsetWidth
      label.height = label.el.offsetHeight
    }
    wake()
  }

  const occupied: { x: number; y: number; w: number; h: number }[] = []
  const spheres = pieces.slice(0, model.parts.length).filter((_, i) => model.parts[i].shape === 'sphere')
  const other = new T.Vector3()
  function covered(mesh: Mesh) {
    // A nearer atom can pass directly in front of the centre during a turn.
    return spheres.some(({ mesh: front }) => {
      if (front === mesh || !front.visible) return false
      other.setFromMatrixPosition(front.matrixWorld)
      return other.z > v.z && Math.hypot(other.x - v.x, other.y - v.y) < front.geometry.boundingSphere!.radius * front.scale.x
    })
  }
  function projectLabels() {
    occupied.length = 0
    plot?.project(camera, width, height, occupied)
    for (const { mesh, el, width: w, height: h } of labels) {
      v.setFromMatrixPosition(mesh.matrixWorld)
      const extent = mesh.geometry.boundingSphere!.radius
      if (v.z < -extent * .25 || mesh.scale.x < .85 || covered(mesh)) {
        el.style.visibility = 'hidden'
        continue
      }
      v.project(camera)
      const x = (v.x + 1) * width / 2, y = (1 - v.y) * height / 2
      const r = extent * pixels
      // Prefer space just outside each part. A central atom carries its name inside.
      const dy = (v.y > 0 ? -1 : 1) * (r + 8 + h / 2)
      const dx = (v.x > 0 ? 1 : -1) * (r + 8 + w / 2)
      const align = T.MathUtils.clamp(x, 5 + w / 2, width - 5 - w / 2) - x
      const candidates = Math.hypot(v.x, v.y) < .1 ? [[0, 0]] : [[align, dy], [dx, 0], [-dx, 0], [align, 0]]
      let visible = false
      for (const [sx, sy] of candidates) {
        const left = x + sx - w / 2, top = y + sy - h / 2
        if (top < 4 || top + h > height - 4 || left < 4 || left + w > width - 4) continue
        if (occupied.some(b => left < b.x + b.w + 4 && left + w + 4 > b.x && top < b.y + b.h + 4 && top + h + 4 > b.y)) continue
        occupied.push({ x: left, y: top, w, h })
        el.style.transform = `translate(${left}px, ${top}px)`
        visible = true
        break
      }
      el.style.visibility = visible ? 'visible' : 'hidden'
    }
  }

  const pointers = new Map<number, { x: number; y: number }>()
  // The pencil draws the lines in over .9s; the wash fades in just behind.
  const sweep = (t: number) => {
    const line = smooth(t), wash = smooth((t - .25) / .75)
    passes.forEach(g => drawn(g, line))
    plot?.reveal(line)
    outline.opacity = Math.min(1, line * 1.5)
    edges.opacity = .9 * line; second.opacity = .38 * line; far.opacity = .5 * line
    materials.forEach(m => { m.uniforms.show.value = wash })
  }
  let calm = reduced(), paused = false, frame = 0, previous = 0, elapsed = 0, built = false
  let vx = 0, vy = 0, released = 0, lastMove = 0
  const spin = spring()
  function yaw(angle: number) {
    if (plot) pivot.rotateZ(angle)
    else pivot.rotateOnWorldAxis(up, angle)
  }
  function turn(x: number, y: number) {
    yaw(x)
    pivot.rotateOnWorldAxis(right, y)
    wake()
  }
  const right = new T.Vector3(1, 0, 0)
  function reset() {
    if (plot) pivot.rotation.set(-Math.PI / 2 + (model.surfaces ? .53 : .31), 0, -1.08, 'XYZ')
    else pivot.rotation.set(.21, -.32, 0, 'YXZ')
    zoom = 1
    vx = vy = 0
    released = performance.now()
    fit()
    wake()
  }
  function wake() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(paint)
  }
  function paint(now: number) {
    frame = 0
    const dt = previous ? Math.min(.06, (now - previous) / 1000) : 0
    previous = now
    elapsed += dt
    if (!built) {
      built = calm || elapsed >= 1.12
      sweep(built ? 1 : elapsed / .9 > 1 ? 1 : elapsed / .9)
      // Use the same time as the springs so a slow first WebGL frame cannot skip the ring.
      const progress = smooth(elapsed / .58)
      const scale = .09 + .91 * progress
      ring.style.transform = 'scale(' + scale + ')'
      ring.style.borderWidth = 2.5 / scale + 'px'
      ring.style.opacity = String(1 - progress)
      if (plot) plot.root.scale.setScalar(built ? 1 : elapsed < .09 ? 0 : growPlot(1, dt, 14, 16))
      for (const p of pieces) {
        const growth = built ? 1 : elapsed < p.delay + .09 ? 0 : p.grow(1, dt, 14, 16)
        p.mesh.visible = growth > 0
        p.mesh.scale.setScalar(growth)
      }
    }
    const idle = !calm && !paused && !pointers.size
    const speed = spin(idle && now - released > 850 ? .16 : 0, dt, 5, 3, !idle)
    if (idle) {
      yaw((vx + speed) * dt)
      pivot.rotateOnWorldAxis(right, vy * dt)
      vx *= Math.exp(-5 * dt)
      vy *= Math.exp(-5 * dt)
    }
    renderer.render(scene, camera)
    projectLabels()
    if (!built || idle) wake()
    else previous = 0
  }

  function magnify(factor: number) {
    zoom = T.MathUtils.clamp(zoom * factor, .7, 1.3)
    fit()
    wake()
  }
  function distance() {
    const [a, b] = Array.from(pointers.values())
    return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y))
  }
  const events = new AbortController()
  const options = { signal: events.signal }
  let dragged = false, lastTap = 0, tapX = 0, tapY = 0
  stage.addEventListener('pointerdown', e => {
    if (e.button !== 0) return
    stage.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    dragged = pointers.size > 1
    lastMove = e.timeStamp
    vx = vy = 0
  }, options)
  stage.addEventListener('pointermove', e => {
    const point = pointers.get(e.pointerId)
    if (!point) return
    const pinch = pointers.size > 1 ? distance() : 0
    const dx = e.clientX - point.x, dy = e.clientY - point.y
    point.x = e.clientX
    point.y = e.clientY
    if (pinch) return magnify(distance() / pinch)
    if (!dx && !dy) return
    dragged = true
    const unit = Math.PI / Math.min(width, height)
    const dt = Math.max(10, e.timeStamp - lastMove) / 1000
    lastMove = e.timeStamp
    vx = T.MathUtils.clamp(dx * unit / dt, -4, 4)
    vy = T.MathUtils.clamp(dy * unit / dt, -4, 4)
    turn(dx * unit, dy * unit)
  }, options)
  function release(e: PointerEvent) {
    if (!pointers.delete(e.pointerId) || pointers.size) return
    released = performance.now()
    if (e.timeStamp - lastMove > 90 || paused || calm) vx = vy = 0
    if (!dragged && e.type === 'pointerup') {
      if (lastTap && e.timeStamp - lastTap < 360 && Math.hypot(tapX - e.clientX, tapY - e.clientY) < 32) {
        reset()
        lastTap = 0
      } else {
        lastTap = e.timeStamp
        tapX = e.clientX
        tapY = e.clientY
      }
    } else lastTap = 0
    wake()
  }
  stage.addEventListener('pointerup', release, options)
  stage.addEventListener('lostpointercapture', release, options)
  stage.addEventListener('wheel', e => {
    e.preventDefault()
    magnify(Math.exp(-e.deltaY * (e.deltaMode ? .04 : .0015)))
  }, { ...options, passive: false })
  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(frame)
    previous = frame = 0
    wake()
  }, options)
  function preferences() {
    calm = reduced()
    if (calm) { elapsed = 1.12; vx = vy = 0 }
    const dark = document.documentElement.hasAttribute('data-dark')
    outline.color.set(dark ? '#d6d3ce' : PENCIL)
    edges.color.copy(outline.color)
    second.color.copy(outline.color)
    far.color.copy(outline.color)
    // Paper showing through: each part is only a light wash of its colour.
    const sheet = new T.Color(getComputedStyle(stage).getPropertyValue('--paper').trim() || (dark ? '#121212' : '#ffffff'))
    materials.forEach((m, name) => {
      m.uniforms.ink.value.copy(outline.color)
      m.uniforms.paper.value.copy(sheet)
      m.uniforms.wash.value.set(colors3d[name as keyof typeof colors3d]).lerp(sheet, dark ? .8 : .72)
    })
    plot?.preferences(dark)
    wake()
  }
  const theme = new MutationObserver(preferences)
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-dark', 'data-calm'] })
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', preferences, options)
  const observer = new ResizeObserver(resize)
  observer.observe(stage)
  resize()
  preferences()
  reset()
  return {
    reset,
    turn(key: string) {
      turn(key === 'ArrowLeft' ? -.2 : key === 'ArrowRight' ? .2 : 0, key === 'ArrowUp' ? -.2 : key === 'ArrowDown' ? .2 : 0)
    },
    toggleSpin() {
      paused = !paused
      vx = vy = 0
      wake()
      return paused
    },
    dispose() {
      cancelAnimationFrame(frame)
      events.abort()
      observer.disconnect()
      theme.disconnect()
      plot?.dispose()
      geometries.forEach(g => g.dispose())
      materials.forEach(m => m.dispose())
      edges.dispose()
      second.dispose()
      far.dispose()
      outline.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
      labels.forEach(l => l.el.remove())
    },
  }
}
