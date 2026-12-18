import type { Drawing, SketchPart } from './sketch'

/** Graphs are computed, never guessed: Blob names the functions, Alar works out every point and every crossing. */

// ---------- a small, safe maths evaluator (no eval): + - * / ^, brackets, x, pi, e, and common functions ----------
const FUNCS: Record<string, (v: number) => number> = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan, sqrt: Math.sqrt, abs: Math.abs, exp: Math.exp, ln: Math.log, log: Math.log10,
}
type Tok = { t: 'num'; v: number } | { t: 'x' } | { t: 'fn'; f: string } | { t: 'op'; o: string } | { t: '(' } | { t: ')' }

function tokenise(src: string): Tok[] | null {
  const s = src.toLowerCase().replace(/\s+/g, '').replace(/²/g, '^2').replace(/³/g, '^3').replace(/[−–]/g, '-').replace(/×/g, '*').replace(/÷/g, '/').replace(/π/g, 'pi')
    .replace(/^y=/, '').replace(/^f\(x\)=/, '')
  const out: Tok[] = []
  let i = 0
  while (i < s.length) {
    const c = s[i]
    const num = s.slice(i).match(/^\d+(\.\d+)?|^\.\d+/)
    if (num) { out.push({ t: 'num', v: parseFloat(num[0]) }); i += num[0].length; continue }
    const word = s.slice(i).match(/^[a-z]+/)
    if (word) {
      const w = word[0]
      // split runs like "xsin" or "2pix" into known pieces
      let j = 0
      while (j < w.length) {
        const rest = w.slice(j)
        const f = Object.keys(FUNCS).sort((a, b) => b.length - a.length).find((k) => rest.startsWith(k))
        if (f) { out.push({ t: 'fn', f }); j += f.length }
        else if (rest.startsWith('pi')) { out.push({ t: 'num', v: Math.PI }); j += 2 }
        else if (rest[0] === 'x') { out.push({ t: 'x' }); j += 1 }
        else if (rest[0] === 'e') { out.push({ t: 'num', v: Math.E }); j += 1 }
        else return null
      }
      i += w.length; continue
    }
    if ('+-*/^'.includes(c)) { out.push({ t: 'op', o: c }); i++; continue }
    if (c === '(') { out.push({ t: '(' }); i++; continue }
    if (c === ')') { out.push({ t: ')' }); i++; continue }
    return null
  }
  // implicit multiplication: 2x, 2(x), x(…), )( , )x, 3sin(x)
  const withTimes: Tok[] = []
  for (const tok of out) {
    const prev = withTimes[withTimes.length - 1]
    const prevEnds = prev && (prev.t === 'num' || prev.t === 'x' || prev.t === ')')
    const starts = tok.t === 'num' || tok.t === 'x' || tok.t === 'fn' || tok.t === '('
    if (prevEnds && starts) withTimes.push({ t: 'op', o: '*' })
    withTimes.push(tok)
  }
  return withTimes
}

const PREC: Record<string, number> = { '+': 1, '-': 1, '*': 2, '/': 2, 'neg': 3, '^': 4 }

/** Turns "x^2 - 4" into a function of x, or null if it is not something we can read safely. */
export function compile(src: string): ((x: number) => number) | null {
  const toks = tokenise(src)
  if (!toks?.length) return null
  const outQ: (Tok | { t: 'op'; o: 'neg' })[] = []
  const ops: (Tok | { t: 'op'; o: 'neg' })[] = []
  let prevValue = false
  for (const tok of toks) {
    if (tok.t === 'num' || tok.t === 'x') { outQ.push(tok); prevValue = true }
    else if (tok.t === 'fn') { ops.push(tok); prevValue = false }
    else if (tok.t === '(') { ops.push(tok); prevValue = false }
    else if (tok.t === ')') {
      while (ops.length && ops[ops.length - 1].t !== '(') outQ.push(ops.pop()!)
      if (!ops.length) return null
      ops.pop()
      if (ops.length && ops[ops.length - 1].t === 'fn') outQ.push(ops.pop()!)
      prevValue = true
    } else {
      const o = !prevValue && (tok.o === '-' || tok.o === '+') ? (tok.o === '-' ? 'neg' : null) : tok.o
      if (o === null) continue // a leading +
      if (o === 'neg') { ops.push({ t: 'op', o } as Tok); prevValue = false; continue } // a sign binds to what follows; it pops nothing
      while (ops.length) {
        const top = ops[ops.length - 1]
        if (top.t === 'fn') { outQ.push(ops.pop()!); continue }
        if (top.t !== 'op') break
        const right = o === '^' || o === 'neg'
        if (PREC[top.o] > PREC[o] || (PREC[top.o] === PREC[o] && !right)) outQ.push(ops.pop()!)
        else break
      }
      ops.push({ t: 'op', o } as Tok)
      prevValue = false
    }
  }
  while (ops.length) { const t = ops.pop()!; if (t.t === '(') return null; outQ.push(t) }
  const run = (x: number) => {
    const st: number[] = []
    for (const t of outQ) {
      if (t.t === 'num') st.push(t.v)
      else if (t.t === 'x') st.push(x)
      else if (t.t === 'fn') { const a = st.pop(); if (a === undefined) return NaN; st.push(FUNCS[t.f](a)) }
      else if (t.t === 'op') {
        if (t.o === 'neg') { const a = st.pop(); if (a === undefined) return NaN; st.push(-a); continue }
        const b = st.pop(), a = st.pop()
        if (a === undefined || b === undefined) return NaN
        st.push(t.o === '+' ? a + b : t.o === '-' ? a - b : t.o === '*' ? a * b : t.o === '/' ? a / b : Math.pow(a, b))
      }
    }
    return st.length === 1 ? st[0] : NaN
  }
  return Number.isFinite(run(1.2345)) || Number.isFinite(run(0.5)) || Number.isFinite(run(2)) ? run : null
}

// ---------- the graph ----------
export interface GraphSpec { functions: string[]; x?: [number, number] }
const COLOURS = ['blue', 'red', 'green', 'purple']
const nice = (v: number) => { const r = Math.round(v * 100) / 100; return Object.is(r, -0) ? '0' : String(r) }

/** Read Blob's {"functions": [...], "x": [min, max]} into a checked spec, or undefined. */
export function cleanGraph(g: unknown): GraphSpec | undefined {
  const o = g as { functions?: unknown; x?: unknown } | null
  if (!o || !Array.isArray(o.functions)) return undefined
  const functions = o.functions.filter((f): f is string => typeof f === 'string' && !!compile(f)).slice(0, 4)
  if (!functions.length) return undefined
  const x = Array.isArray(o.x) && o.x.length === 2 && o.x.every((v) => typeof v === 'number' && Number.isFinite(v)) && (o.x[0] as number) < (o.x[1] as number)
    ? [Math.max(-1000, o.x[0] as number), Math.min(1000, o.x[1] as number)] as [number, number] : undefined
  return { functions, x }
}

/** Every point where y changes sign along the samples, refined by halving. */
function crossings(f: (x: number) => number, a: number, b: number, n = 400): number[] {
  const out: number[] = []
  let x0 = a, y0 = f(a)
  for (let i = 1; i <= n; i++) {
    const x1 = a + ((b - a) * i) / n, y1 = f(x1)
    if (Number.isFinite(y0) && Number.isFinite(y1)) {
      if (y0 === 0) out.push(x0)
      else if (y0 * y1 < 0 && Math.abs(y1 - y0) < (Math.abs(y0) + Math.abs(y1)) * 2 + 1) {
        let lo = x0, hi = x1
        for (let k = 0; k < 50; k++) { const m = (lo + hi) / 2; (f(lo) * f(m) <= 0) ? (hi = m) : (lo = m) }
        out.push((lo + hi) / 2)
      }
    }
    x0 = x1; y0 = y1
  }
  return out.filter((v, i, arr) => i === 0 || Math.abs(v - arr[i - 1]) > (b - a) / 200)
}

/** Draw the graph in the 0 to 100 board box: axes, each curve, its equation, and labelled crossings and intercepts. */
export function graphDrawing(spec: GraphSpec): Drawing {
  const fs = spec.functions.map((src) => ({ src, f: compile(src)! }))
  const [xa, xb] = spec.x ?? [-5, 5]
  // y range from the curves themselves, ignoring blow-ups (tan, 1/x), always showing y = 0
  const ys: number[] = []
  for (const { f } of fs) for (let i = 0; i <= 200; i++) { const y = f(xa + ((xb - xa) * i) / 200); if (Number.isFinite(y)) ys.push(y) }
  ys.sort((p, q) => p - q)
  const q = (p: number) => ys[Math.min(ys.length - 1, Math.max(0, Math.round(p * (ys.length - 1))))] ?? 0
  let ya = Math.min(0, ys.length > 20 ? q(0.03) : q(0)), yb = Math.max(0, ys.length > 20 ? q(0.97) : q(1))
  if (yb - ya < 1e-9) { ya -= 1; yb += 1 }
  const pad = (yb - ya) * 0.12; ya -= pad; yb += pad
  const L = 12, R = 88, T = 10, B = 90
  const X = (x: number) => L + ((x - xa) / (xb - xa)) * (R - L)
  const Y = (y: number) => B - ((y - ya) / (yb - ya)) * (B - T)
  const parts: SketchPart[] = []
  const axisY = ya <= 0 && 0 <= yb ? Y(0) : B
  const axisX = xa <= 0 && 0 <= xb ? X(0) : L
  parts.push({ kind: 'arrow', points: [[L - 2, axisY], [R + 4, axisY]], color: 'black' })
  parts.push({ kind: 'arrow', points: [[axisX, B + 2], [axisX, T - 4]], color: 'black' })
  parts.push({ kind: 'text', x: R + 6, y: axisY + 1, text: 'x', color: 'black' })
  parts.push({ kind: 'text', x: axisX + 2, y: T - 5, text: 'y', color: 'black' })
  parts.push({ kind: 'text', x: L, y: axisY + 5, text: nice(xa), color: 'black', anchor: 'middle' })
  parts.push({ kind: 'text', x: R, y: axisY + 5, text: nice(xb), color: 'black', anchor: 'middle' })
  fs.forEach(({ src, f }, i) => {
    const color = COLOURS[i % COLOURS.length]
    let seg: [number, number][] = []
    const flush = () => { if (seg.length >= 2) parts.push({ kind: 'curve', points: seg.slice(0, 60), color }); seg = [] }
    const n = 120
    for (let k = 0; k <= n; k++) {
      const x = xa + ((xb - xa) * k) / n, y = f(x)
      if (!Number.isFinite(y) || y < ya || y > yb) { flush(); continue }
      seg.push([X(x), Y(y)])
      if (seg.length === 60) { const last = seg[seg.length - 1]; flush(); seg = [last] }
    }
    flush()
    parts.push({ kind: 'text', x: L + 2, y: T + 3 + i * 5, text: 'y = ' + src.replace(/^\s*y\s*=\s*/i, ''), color })
  })
  // key points: x-intercepts, y-intercepts and where two curves cross
  const pts: { x: number; y: number }[] = []
  for (const { f } of fs) {
    for (const r of crossings(f, xa, xb)) pts.push({ x: r, y: 0 })
    if (xa <= 0 && 0 <= xb && Number.isFinite(f(0))) pts.push({ x: 0, y: f(0) })
  }
  if (fs.length >= 2) {
    const [a, b] = fs
    for (const r of crossings((x) => a.f(x) - b.f(x), xa, xb)) pts.push({ x: r, y: a.f(r) })
  }
  const seen: { x: number; y: number }[] = []
  for (const p of pts) {
    if (p.y < ya || p.y > yb || seen.some((s) => Math.abs(s.x - p.x) < (xb - xa) / 60 && Math.abs(s.y - p.y) < (yb - ya) / 60)) continue
    seen.push(p)
    if (seen.length > 8) break
    parts.push({ kind: 'circle', x: X(p.x), y: Y(p.y), r: 1.2, fill: true, color: 'black' })
    parts.push({ kind: 'text', x: X(p.x) + 2, y: Y(p.y) - 2.5, text: `(${nice(p.x)}, ${nice(p.y)})`, color: 'black' })
  }
  return { parts }
}
