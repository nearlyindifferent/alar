import type { BufferGeometry, ShaderMaterial } from 'three'

type Three = typeof import('three')

/** A smooth, position-only wobble field: the same point always moves the same way, so seams never open. */
function wobble(x: number, y: number, z: number, seed: number, out: number[]) {
  out[0] = Math.sin(x * 3.1 + y * 1.7 + seed) + .6 * Math.sin(z * 5.3 - x * 2.1 + seed * 2.3)
  out[1] = Math.sin(y * 2.9 - z * 1.9 + seed * 1.7) + .6 * Math.sin(x * 4.7 + y * 3.3 + seed)
  out[2] = Math.sin(z * 3.3 + x * 2.3 - seed) + .6 * Math.sin(y * 5.1 - z * 2.7 + seed * 1.3)
}

/** Copy of a geometry with every vertex nudged by the wobble field (pencil silhouettes). */
export function fuzz(geo: BufferGeometry, amount: number, seed: number) {
  const copy = geo.clone()
  const pos = copy.getAttribute('position')
  const w = [0, 0, 0], k = amount / 1.6
  for (let i = 0; i < pos.count; i++) {
    wobble(pos.getX(i), pos.getY(i), pos.getZ(i), seed, w)
    pos.setXYZ(i, pos.getX(i) + w[0] * k, pos.getY(i) + w[1] * k, pos.getZ(i) + w[2] * k)
  }
  return copy
}

/**
 * Hand-drawn pass over line segments (pairs of points): each segment is split, wobbled and
 * overshoots its corners a little, like a pencil that does not stop exactly on the mark.
 */
export function sketchLines(T: Three, edges: BufferGeometry, amount: number, seed: number, piece: number) {
  const src = edges.getAttribute('position')
  const out: number[] = []
  const a = new T.Vector3(), b = new T.Vector3(), p = new T.Vector3(), w = [0, 0, 0]
  const k = amount / 1.6
  for (let i = 0; i + 1 < src.count; i += 2) {
    a.fromBufferAttribute(src, i)
    b.fromBufferAttribute(src, i + 1)
    const len = a.distanceTo(b)
    if (len < 1e-6) continue
    // Stable per-edge overshoot, longer on one end.
    const h = Math.abs(Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453) % 1
    const over = amount * (.7 + 1.6 * h) / len
    const s = -over * (1 - h), e = 1 + over * h + over * .3
    const n = Math.min(10, Math.max(2, Math.ceil(len / piece)))
    let prev: number[] | undefined
    for (let j = 0; j <= n; j++) {
      p.lerpVectors(a, b, s + (e - s) * j / n)
      wobble(p.x, p.y, p.z, seed, w)
      const q = [p.x + w[0] * k, p.y + w[1] * k, p.z + w[2] * k]
      if (prev) out.push(...prev, ...q)
      prev = q
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(out, 3))
  return geo
}

/**
 * Flat pale wash of a part's colour, with pencil hatching on the side turned away from the light.
 * No lighting gradient: a pixel is either wash or a hatch stroke.
 */
export function washMaterial(T: Three): ShaderMaterial {
  return new T.ShaderMaterial({
    polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
    uniforms: { wash: { value: new T.Color() }, ink: { value: new T.Color() }, paper: { value: new T.Color() }, show: { value: 1 }, px: { value: 1 } },
    vertexShader: `
      varying vec3 vn;
      void main() {
        vn = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 wash; uniform vec3 ink; uniform vec3 paper; uniform float show; uniform float px;
      varying vec3 vn;
      float stroke(float t, float width) { return 1.0 - smoothstep(width, width + .12, abs(fract(t) - .5) * 2.0); }
      void main() {
        float d = dot(normalize(vn), normalize(vec3(-.45, .55, .7)));
        vec2 f = gl_FragCoord.xy / px;
        float jitter = 1.4 * sin(f.y * .11 + f.x * .05);
        float hatch = 0.0;
        if (d < -.05) hatch = stroke((f.x + f.y + jitter) / 6.0, .22);
        if (d < -.5) hatch = max(hatch, stroke((f.x - f.y + jitter) / 6.0, .22));
        gl_FragColor = vec4(mix(paper, mix(wash, ink, hatch * .5), show), 1.0);
        #include <colorspace_fragment>
      }`,
  })
}

/** A line pass that a pencil reveals front to back: only the first part of its segments is drawn. */
export const drawn = (geo: BufferGeometry, t: number) => geo.setDrawRange(0, Math.ceil(geo.getAttribute('position').count * t) & ~1)
