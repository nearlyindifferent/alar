import { expect, test } from 'vitest'
import { cleanDrawing, drawingSkeleton, INKS, svgDrawing, TINTS } from './sketch'

test('triangle labels clear all three sides and stay outside, in the drawing', () => {
  // The diagonal runs from (80, 40) to (320, 280) relative to the origin.
  for (const closed of [true, false]) {
    const elements = drawingSkeleton({ parts: [
      ...closed ? [{ kind: 'line' as const, closed, points: [[20, 10], [20, 70], [80, 70]] as [number, number][] }]
        : [
          { kind: 'line' as const, points: [[20, 10], [20, 70]] as [number, number][] },
          { kind: 'line' as const, points: [[20, 70], [80, 70]] as [number, number][] },
          { kind: 'line' as const, points: [[20, 10], [80, 70]] as [number, number][] },
        ],
      { kind: 'text', x: 50, y: 40, text: 'hypotenuse', anchor: 'middle' },
      { kind: 'text', x: 20, y: 40, text: 'height' },
      { kind: 'text', x: 50, y: 70, text: 'base' },
      { kind: 'text', x: 53, y: 10, text: 'clear' },
    ] }, 17, 31, 400)
    const boxes = elements.filter(e => e.type === 'text').map(e => {
      const x = Number(e.x) - 17, y = Number(e.y) - 31
      return { x, y, right: x + String(e.text).length * 8.6, bottom: y + 20 }
    })
    for (const { x, y, right, bottom } of boxes) {
      expect(x >= 0 && y >= 0 && right <= 400 && bottom <= 400).toBe(true)
      expect(right < 75 || x > 85).toBe(true)
      expect(bottom < 275 || y > 285).toBe(true)
      expect(bottom < x - 45 || y > right - 35).toBe(true)
    }
    expect(boxes[0].bottom).toBeLessThan(boxes[0].x - 45)
    expect(boxes[1].right).toBeLessThan(75)
    expect(boxes[2].y).toBeGreaterThan(285)
    expect(boxes[3]).toMatchObject({ x: 212, y: 30 })
  }
})

test('a displaced label avoids a clear neighbour, an ellipse and a leader without moving its target', () => {
  const [,, leader, fixed, moved] = drawingSkeleton({ parts: [
    { kind: 'circle', x: 50, y: 50, r: 20, ry: 12 },
    { kind: 'rect', x: 20, y: 45, w: 10, h: 10 },
    { kind: 'arrow', points: [[70, 50], [52, 50]] },
    { kind: 'text', x: 73, y: 50, text: 'fixed' },
    { kind: 'text', x: 70, y: 50, text: 'rim' },
  ] }, 0, 0, 400)
  expect(leader).toMatchObject({ x: 280, y: 200, points: [[0, 0], [-72, 0]] })
  expect(fixed).toMatchObject({ x: 292, y: 190 })
  const x = Number(moved.x), y = Number(moved.y)
  expect(x + 26 < 287 || x > 340 || y + 20 < 185 || y > 215).toBe(true)
  expect(x > 285 || y + 20 < 195 || y > 205).toBe(true)
  const dx = Math.max(0, x - 200, 200 - x - 26), dy = Math.max(0, y - 200, 200 - y - 20)
  expect((dx / 80) ** 2 + (dy / 48) ** 2).toBeGreaterThan(1)
})

test('a messy drawing reply is cleaned, never trusted', () => {
  const d = cleanDrawing({ parts: [
    { kind: 'curve', points: [[0, 100], [50, 0], [100, 100]] },
    { kind: 'circle', x: 50, y: 50, r: 10, color: 'red' },
    { kind: 'line', points: [[1, 1]] }, // one point: dropped
    { kind: 'rect', x: 'a', y: 0, w: 5, h: 5 }, // bad number: dropped
    { kind: 'text', x: 500, y: 20, text: 'vertex' }, // clamped into the box
    { kind: 'blob', x: 1 }, // unknown kind: dropped
  ] })!
  expect(d.parts.map((p) => p.kind)).toEqual(['curve', 'circle', 'text'])
  expect(d.parts[2]).toMatchObject({ x: 110 })
  expect(cleanDrawing({ parts: [] })).toBeUndefined()
  expect(cleanDrawing('nope')).toBeUndefined()
})

test('a drawing becomes board elements in the right place and size', () => {
  const [curve, circle] = drawingSkeleton({ parts: [
    { kind: 'curve', points: [[0, 100], [50, 0], [100, 100]] },
    { kind: 'circle', x: 50, y: 50, r: 10, color: 'red' },
  ] }, 10, 20, 200)
  expect(curve).toMatchObject({ type: 'line', x: 10, y: 220, points: [[0, 0], [100, -200], [200, 0]], roundness: { type: 2 } })
  expect(circle).toMatchObject({ type: 'ellipse', x: 90, y: 100, width: 40, height: 40, strokeColor: '#e03131' })
})

test('fill is kept only on closed shapes and becomes a flat pale fill of the part ink', () => {
  const d = cleanDrawing({ parts: [
    { kind: 'circle', x: 50, y: 50, r: 15, color: 'orange', fill: true },
    { kind: 'rect', x: 10, y: 10, w: 20, h: 20, fill: true },
    { kind: 'line', points: [[0, 0], [20, 0], [10, 20]], closed: true, color: 'green', fill: true },
    { kind: 'curve', points: [[0, 0], [20, 10], [10, 20]], closed: true, color: 'purple', fill: true },
    { kind: 'line', points: [[0, 0], [20, 20]], fill: true }, // open line: no fill
    { kind: 'line', points: [[0, 0], [20, 20]], closed: true, fill: true }, // 2 points: no fill
    { kind: 'arrow', points: [[0, 0], [20, 20]], fill: true }, // arrow: no fill
    { kind: 'text', x: 10, y: 10, text: 'hi', fill: true }, // text: no fill
  ] })!
  expect(d.parts).toHaveLength(8)
  expect(d.parts[0]).toMatchObject({ kind: 'circle', fill: true })
  expect(d.parts[1]).toMatchObject({ kind: 'rect', fill: true })
  expect(d.parts[2]).toMatchObject({ kind: 'line', closed: true, fill: true })
  expect(d.parts[3]).toMatchObject({ kind: 'curve', closed: true, fill: true })
  expect('fill' in d.parts[4]).toBe(false)
  expect('fill' in d.parts[5]).toBe(false)
  expect('fill' in d.parts[6]).toBe(false)
  expect('fill' in d.parts[7]).toBe(false)

  const sk = drawingSkeleton(d, 0, 0, 100)
  expect(sk[0]).toMatchObject({ type: 'ellipse', strokeColor: INKS.orange, backgroundColor: TINTS.orange, fillStyle: 'solid' })
  expect(sk[1]).toMatchObject({ type: 'rectangle', strokeColor: INKS.blue, backgroundColor: TINTS.blue, fillStyle: 'solid' })
  expect(sk[2]).toMatchObject({ type: 'line', strokeColor: INKS.green, backgroundColor: TINTS.green, fillStyle: 'solid' })
  expect(sk[3]).toMatchObject({ type: 'line', strokeColor: INKS.purple, backgroundColor: TINTS.purple, fillStyle: 'solid', roundness: { type: 2 } })
  expect(sk[4].fillStyle).toBeUndefined()
  expect(sk[5].fillStyle).toBeUndefined()
  expect(sk[6].fillStyle).toBeUndefined()
  expect(sk[7].fillStyle).toBeUndefined()
})

test('svgDrawing turns ink-filled closed shapes into filled parts while keeping text as text', () => {
  type FakeNode = {
    localName: string
    attrs: Map<string, string>
    children: FakeNode[]
    parent: FakeNode | null
    textContent: string
    style: { cssText: string }
    setAttribute(k: string, v: string): void
    getAttribute(k: string): string | null
    appendChild(c: FakeNode): FakeNode
    remove(): void
    querySelectorAll(sel: string): FakeNode[]
    getCTM(): { a: number; b: number; c: number; d: number; e: number; f: number }
    x?: { baseVal: { value: number } }
    y?: { baseVal: { value: number } }
    width?: { baseVal: { value: number } }
    height?: { baseVal: { value: number } }
    x1?: { baseVal: { value: number } }
    y1?: { baseVal: { value: number } }
    x2?: { baseVal: { value: number } }
    y2?: { baseVal: { value: number } }
    points?: { x: number; y: number }[]
  }
  const makeNode = (tag: string, attrs: Record<string, string> = {}, text = ''): FakeNode => {
    const map = new Map(Object.entries(attrs))
    const numAttr = (k: string) => ({ baseVal: { value: parseFloat(map.get(k) ?? '0') } })
    const node: FakeNode = {
      localName: tag,
      attrs: map,
      children: [],
      parent: null,
      textContent: text,
      style: { cssText: '' },
      setAttribute(k, v) { map.set(k, v) },
      getAttribute(k) { return map.get(k) ?? null },
      appendChild(c) { c.parent = node; node.children.push(c); return c },
      remove() { /* noop */ },
      querySelectorAll(sel) {
        const wanted = new Set(sel.split(',').map((s) => s.trim()))
        const found: FakeNode[] = []
        const walk = (n: FakeNode) => { for (const c of n.children) { if (wanted.has(c.localName)) found.push(c); walk(c) } }
        walk(node)
        return found
      },
      getCTM() { return { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 } },
      get x() { return numAttr('x') },
      get y() { return numAttr('y') },
      get width() { return numAttr('width') },
      get height() { return numAttr('height') },
      get x1() { return numAttr('x1') },
      get y1() { return numAttr('y1') },
      get x2() { return numAttr('x2') },
      get y2() { return numAttr('y2') },
      get points() {
        return (map.get('points') ?? '').trim().split(/\s+/).filter(Boolean).map((pair) => {
          const [px, py] = pair.split(',').map(Number)
          return { x: px, y: py }
        })
      },
    }
    return node
  }
  const inherit = (n: FakeNode, attr: string, fallback: string): string => {
    for (let cur: FakeNode | null = n; cur; cur = cur.parent) {
      const v = cur.getAttribute(attr)
      if (v !== null) return v
    }
    return fallback
  }

  const fakeRoot = makeNode('svg', { viewBox: '0 0 100 100' })
  const group = fakeRoot.appendChild(makeNode('g', { fill: 'none' }))
  group.appendChild(makeNode('rect', { x: '10', y: '10', width: '20', height: '20', stroke: '#1e1e1e', fill: '#2f9e44' }))
  group.appendChild(makeNode('polygon', { points: '50,10 80,50 20,50', fill: '#e03131' }))
  group.appendChild(makeNode('rect', { x: '60', y: '60', width: '15', height: '15', stroke: '#1d3fe0' }))
  group.appendChild(makeNode('rect', { x: '5', y: '60', width: '15', height: '15', stroke: '#1e1e1e', fill: 'white' }))
  group.appendChild(makeNode('line', { x1: '0', y1: '50', x2: '100', y2: '50', stroke: '#2f9e44', fill: '#2f9e44' }))
  group.appendChild(makeNode('text', { x: '78', y: '30', fill: '#1e1e1e' }, 'Leaf'))

  const origDoc = globalThis.document
  const origParser = globalThis.DOMParser
  const origPoint = globalThis.DOMPoint
  const origStyle = globalThis.getComputedStyle
  try {
    Object.defineProperty(globalThis, 'document', {
      configurable: true,
      value: { createElementNS: (_ns: string, tag: string) => makeNode(tag), body: { appendChild: () => {} } },
    })
    Object.defineProperty(globalThis, 'DOMParser', {
      configurable: true,
      value: class { parseFromString() { return { documentElement: fakeRoot } } },
    })
    Object.defineProperty(globalThis, 'DOMPoint', {
      configurable: true,
      value: class {
        x: number; y: number
        constructor(x: number, y: number) { this.x = x; this.y = y }
        matrixTransform() { return this }
      },
    })
    Object.defineProperty(globalThis, 'getComputedStyle', {
      configurable: true,
      value: (el: FakeNode) => ({
        stroke: inherit(el, 'stroke', 'none'),
        fill: inherit(el, 'fill', 'none'),
        textAnchor: inherit(el, 'text-anchor', 'start'),
      }),
    })

    const d = svgDrawing('<svg viewBox="0 0 100 100"></svg>')!
    expect(d.parts).toHaveLength(6)
    expect(d.parts[0]).toMatchObject({ kind: 'line', closed: true, fill: true, color: 'green' })
    expect(d.parts[1]).toMatchObject({ kind: 'line', closed: true, fill: true, color: 'red' })
    expect(d.parts[2]).toMatchObject({ kind: 'line', color: 'blue' })
    expect('fill' in d.parts[2]).toBe(false)
    expect(d.parts[3]).toMatchObject({ kind: 'line', color: 'black' })
    expect('fill' in d.parts[3]).toBe(false)
    expect(d.parts[4]).toMatchObject({ kind: 'line', color: 'green' })
    expect('fill' in d.parts[4]).toBe(false)
    expect(d.parts[5]).toMatchObject({ kind: 'text', text: 'Leaf', color: 'black' })
    expect('fill' in d.parts[5]).toBe(false)

    const sk = drawingSkeleton(d, 0, 0, 100)
    expect(sk[0]).toMatchObject({ type: 'line', strokeColor: INKS.green, backgroundColor: TINTS.green, fillStyle: 'solid' })
    expect(sk[1]).toMatchObject({ type: 'line', strokeColor: INKS.red, backgroundColor: TINTS.red, fillStyle: 'solid' })
    expect(sk[2].fillStyle).toBeUndefined()
    expect(sk[5]).toMatchObject({ type: 'text', text: 'Leaf', strokeColor: INKS.black })
  } finally {
    Object.defineProperty(globalThis, 'document', { configurable: true, value: origDoc })
    Object.defineProperty(globalThis, 'DOMParser', { configurable: true, value: origParser })
    Object.defineProperty(globalThis, 'DOMPoint', { configurable: true, value: origPoint })
    Object.defineProperty(globalThis, 'getComputedStyle', { configurable: true, value: origStyle })
  }
})

test('cleanDrawing validates steps (2 to 6, captions trimmed/capped, total parts capped)', () => {
  const dot = { kind: 'circle', x: 50, y: 50, r: 10 }
  // Fewer than 2 valid steps: the one good scene still shows, as a single drawing (never nothing)
  expect(cleanDrawing({ steps: [{ caption: 'Only one', parts: [dot] }] })?.parts).toHaveLength(1)
  expect(cleanDrawing({ steps: [{ caption: 'Valid', parts: [dot] }, { caption: 'Empty', parts: [] }] })?.steps).toBeUndefined()
  // SVG-style names are understood instead of dropped
  expect(cleanDrawing({ parts: [{ kind: 'polygon', points: [[0, 0], [10, 0], [5, 9]] }, { kind: 'ellipse', x: 50, y: 50, rx: 8, ry: 4 }] })?.parts.map((p) => p.kind)).toEqual(['line', 'circle'])

  // Trims & caps captions, cleans parts, caps at 6 steps
  const many = Array.from({ length: 8 }, (_, i) => ({
    caption: `  Step ${i + 1}: ${'x'.repeat(80)}  `,
    parts: [dot, { kind: 'line', points: [[0, 0], [10, 10]], fill: true }, { kind: 'bad' }],
  }))
  const d = cleanDrawing({ steps: many })!
  expect(d.steps).toHaveLength(6)
  expect(d.steps![0].caption.length).toBe(60)
  expect(d.steps![0].caption.startsWith('Step 1:')).toBe(true)
  expect(d.steps![0].parts).toHaveLength(2)
  expect('fill' in d.steps![0].parts[1]).toBe(false)

  // Caps total parts across all steps at 120
  const heavy = Array.from({ length: 5 }, (_, i) => ({
    caption: `Heavy ${i + 1}`,
    parts: Array.from({ length: 40 }, () => dot),
  }))
  const capped = cleanDrawing({ steps: heavy })!
  const totalParts = capped.steps!.reduce((sum, s) => sum + s.parts.length, 0)
  expect(totalParts).toBe(120)

  // Single drawing allows up to 50 parts (raised from 40)
  const bigSingle = cleanDrawing({ parts: Array.from({ length: 60 }, () => dot) })!
  expect(bigSingle.parts).toHaveLength(50)
})

test('drawingSkeleton lays out steps in reading order with arrows, captions, and row wrap after 3', () => {
  const mk = (caption: string, color: string) => ({
    caption,
    parts: [{ kind: 'circle' as const, x: 50, y: 50, r: 20, color, fill: true }],
  })
  const sk = drawingSkeleton({
    parts: [],
    steps: [
      mk('1. Whole pizza', 'orange'),
      mk('2. Cut in 4', 'orange'),
      mk('3. Shade 1 slice', 'red'),
      mk('4. That is 1/4', 'red'),
    ],
  }, 100, 50)

  // Exact reading order: [scene 0, cap 0, arrow 0->1, scene 1, cap 1, arrow 1->2, scene 2, cap 2, wrap arrow 2->3, scene 3, cap 3]
  expect(sk.map((e) => e.type)).toEqual([
    'ellipse', 'text', 'arrow',
    'ellipse', 'text', 'arrow',
    'ellipse', 'text', 'arrow',
    'ellipse', 'text',
  ])

  const [s0, c0, a01, s1, c1, a12, s2, c2, a23, s3, c3] = sk as Array<Record<string, any>>
  // Row 0 scenes share the same y and step left to right with equal size
  expect(s0.y).toBe(s1.y)
  expect(s1.y).toBe(s2.y)
  expect(s0.width).toBe(s1.width)
  expect(s1.width).toBe(s3.width)
  expect(s1.x).toBeGreaterThan(s0.x)
  expect(s2.x).toBeGreaterThan(s1.x)

  // Step 4 wraps to row 1, aligned under step 1 and below row 0 captions
  expect(s3.x).toBe(s0.x)
  expect(s3.y).toBeGreaterThan(c0.y)

  // Captions sit under their scenes and format fractions with plainMaths
  expect(c0.y).toBeGreaterThan(s0.y + s0.height)
  expect(c1.y).toBe(c0.y)
  expect(c3.y).toBeGreaterThan(s3.y + s3.height)
  expect(c3.text).toContain('¹⁄₄')

  // Same-row arrows sit between consecutive scenes pointing right
  expect(a01.x).toBeGreaterThan(s0.x + s0.width)
  expect(a01.x).toBeLessThan(s1.x)
  expect(a01.points[1][0]).toBeGreaterThan(0)
  expect(a01.points[1][1]).toBe(0)
  expect(a12.x).toBeGreaterThan(s1.x + s1.width)
  expect(a12.x).toBeLessThan(s2.x)

  // Row-wrap arrow routes cleanly below row 0 captions back to step 4 on the left
  expect(a23.y).toBeGreaterThan(c2.y)
  const end = a23.points[a23.points.length - 1]
  expect(end[0]).toBeLessThan(0)
  expect(a23.y + end[1]).toBeLessThan(s3.y)
})
