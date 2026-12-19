import { ball, link, model, only, part, path, type Example, type Point, type Request3d } from './parts'

const ex = (m: ReturnType<typeof model>, text: string): Example => ({ model3d: m, text })

/** Heart seen from the front: the patient's right is on the viewer's left. Red = oxygenated, blue = deoxygenated. */
export function heart(input: Request3d): Example {
  only(input, 'valves')
  if (input.valves !== undefined && typeof input.valves !== 'boolean') throw Error('Valves must be true or false.')
  const valves = input.valves !== false
  const m = model('Heart · four chambers')
  m.parts.push(
    ball([-3.2, 2.6, 0], 1.6, 'blue', 'Right atrium'), ball([3.2, 2.6, 0], 1.6, 'red', 'Left atrium'),
    ball([-2.2, -1.4, 0], 1.6, 'blue', 'Right ventricle'), ball([2.4, -1.6, 0], 1.9, 'red', 'Left ventricle'),
    // Muscle walls: the left ventricle pumps blood all round the body, so its wall is much thicker.
    part('torus', [-2.2, -1.4, 0], [1.9, .18], 'grey'), part('torus', [2.4, -1.6, 0], [2.5, .5], 'grey', 'Thick wall'),
    part('box', [0, .2, 0], [.25, 6.8, 1.2], 'grey', 'Septum'),
    part('cylinder', [-3.2, 5.3, 0], [.55, 3], 'blue', 'Vena cava'),
    part('cylinder', [.9, 2.9, -.3], [.5, 4.2], 'red', 'Aorta'),
    part('cylinder', [-.8, 2.1, .5], [.45, 2.6], 'blue', 'Pulmonary artery'),
    part('cylinder', [5.7, 2.9, 0], [.45, 1.8], 'red', 'Pulmonary vein', [0, 0, 90]),
    part('cylinder', [5.7, 1.9, .6], [.4, 1.8], 'red', '', [0, 0, 90]),
  )
  path(m, [[.9, 5, -.3], [1.3, 6, -.3], [2.4, 6.7, -.3], [3.6, 6.5, -.3], [4.4, 5.6, -.3], [4.6, 4.4, -.3]], 'red', .5)
  m.links.push(link([-.8, 3.4, .5], [1.5, 5, .6], 'blue', .3), link([-.8, 3.4, .5], [-2.6, 5.2, .5], 'blue', .3))
  if (valves) m.parts.push(
    part('box', [-2.7, .6, 0], [1.4, .15, 1], 'white', 'Tricuspid valve'), part('box', [2.8, .6, 0], [1.4, .15, 1], 'white', 'Bicuspid valve'),
    part('box', [.9, .8, -.3], [.8, .15, .8], 'white', 'Aortic valve'), part('box', [-.8, .8, .5], [.8, .15, .8], 'white', 'Pulmonary valve'),
  )
  return ex(m, 'The heart has four chambers: two atria on top and two ventricles below.\n' +
    'Blue shows deoxygenated blood, red shows oxygenated blood.\n' +
    'The left ventricle has the thickest wall because it pumps blood to the whole body.' +
    (valves ? '\nValves stop blood flowing backwards.' : ''))
}

/** Leaf cut across: layers stacked top to bottom with light coming in from above. */
export function leaf(input: Request3d): Example {
  only(input)
  const m = model('Leaf · cross-section')
  const row = (n: number, x0: number, dx: number, skip = -1) =>
    Array.from({ length: n }, (_, i) => x0 + dx * i).filter((_, i) => i !== skip)
  row(6, -4.25, 1.7).forEach((x, i) => m.parts.push(part('box', [x, 3.1, 0], [1.6, .5, 2.4], 'white', i === 0 ? 'Upper epidermis' : '')))
  row(9, -4, 1).forEach((x, i) => m.parts.push(part('capsule', [x, 1.6, 0], [.4, 1.1], 'green', i === 0 ? 'Palisade cells' : '')))
  const spongy: Point[] = [[-3.8, -.4, 0], [-2.7, -1.1, .4], [-1.7, -.2, -.2], [.3, -1, .3], [1.2, -.1, -.3], [2.2, -1.1, .2], [-.8, -.9, 0]]
  spongy.forEach((p, i) => m.parts.push(ball(p, .6, 'green', i === 0 ? 'Spongy mesophyll' : '')))
  m.parts.push(ball([-2.2, -.7, 0], .3, 'white', 'Air space'))
  // The stoma is the gap in the lower epidermis, with a guard cell each side.
  row(6, -4.25, 1.7, 2).forEach((x, i) => m.parts.push(part('box', [x, -2.4, 0], [1.6, .5, 2.4], 'white', i === 0 ? 'Lower epidermis' : '')))
  m.parts.push(part('capsule', [-1.9, -2.4, 0], [.33, .4], 'orange', 'Guard cells'), part('capsule', [-.5, -2.4, 0], [.33, .4], 'orange'))
  m.parts.push(ball([-1.2, -2.4, 0], .2, 'grey', 'Stoma'))
  // Vein in section: xylem above, phloem below.
  m.parts.push(part('cylinder', [4.2, 0, 0], [.45, 2], 'blue', 'Xylem', [90, 0, 0]),
    part('cylinder', [4.2, -.95, 0], [.4, 2], 'orange', 'Phloem', [90, 0, 0]))
  m.parts.push(part('cone', [0, 5.2, 0], [.5, 1], 'yellow', 'Sunlight', [180, 0, 0]))
  return ex(m, 'Light enters through the upper epidermis. Palisade cells have the most chloroplasts, so most photosynthesis happens there.\n' +
    'Air spaces in the spongy mesophyll let gases move. Gases pass through the stomata, which guard cells open and close.\n' +
    'Xylem carries water up. Phloem carries sugars away.')
}

/** Motor neuron: signals travel left to right, from the dendrites to the nerve endings. */
export function neuron(input: Request3d): Example {
  only(input)
  const m = model('Motor neuron')
  const c: Point = [-4.5, 0, 0]
  m.parts.push(ball(c, 1.5, 'blue', 'Cell body'))
  const dirs: Point[] = [[-1, .8, .2], [-1, -.8, -.2], [-1.2, .1, .8], [-.6, 1.3, -.5], [-.6, -1.3, .5]]
  dirs.forEach((raw, i) => {
    const len = Math.hypot(...raw), d = raw.map(x => x / len) as Point
    const at = (r: number, off: Point = [0, 0, 0]): Point => [c[0] + r * d[0] + off[0], c[1] + r * d[1] + off[1], c[2] + r * d[2] + off[2]]
    m.links.push(link(at(1.4), at(2.7), 'blue', .12))
    for (const s of [-1, 1]) {
      const tip = at(3.9, [-.3, .8 * s, .5 * s * (i % 2 ? -1 : 1)])
      m.links.push(link(at(2.7), tip, 'blue', .08))
      if (i === 2 && s === 1) m.parts.push(ball(tip, .15, 'blue', 'Dendrites'))
    }
  })
  m.links.push(link([-3, 0, 0], [7.6, 0, 0], 'grey', .18))
  for (let i = 0; i < 4; i++) m.parts.push(part('capsule', [-1.2 + 2.5 * i, 0, 0], [.55, 1], 'yellow', i === 1 ? 'Myelin sheath' : '', [0, 0, 90]))
  m.parts.push(ball([.05, 0, 0], .12, 'black', 'Node of Ranvier'))
  ;([[9.2, 1, .8], [9.2, -1, .8], [9.2, 1, -.8], [9.2, -1, -.8]] as Point[]).forEach((tip, i) => {
    m.links.push(link([7.6, 0, 0], tip, 'grey', .1))
    m.parts.push(ball(tip, .3, 'orange', i === 0 ? 'Nerve endings' : ''))
  })
  return ex(m, 'A motor neuron carries impulses from the brain or spinal cord to a muscle.\n' +
    'Dendrites receive the signal. It travels along the axon. The myelin sheath insulates the axon and speeds the impulse up.\n' +
    'The nerve endings pass the signal on to the muscle.')
}

/** Red blood cell: a biconcave disc, thick rim and thin middle, with no nucleus. */
export function redBloodCell(input: Request3d): Example {
  only(input)
  const m = model('Red blood cell · biconcave disc')
  m.parts.push(part('torus', [0, 0, 0], [2.3, 1], 'red', 'Biconcave disc', [-65, 0, 0]),
    part('cylinder', [0, 0, 0], [2.3, 1], 'red', 'Thin centre', [25, 0, 0]))
  ;([[2.9, 1.1, .6], [-2.6, 1.4, -.5], [.4, -2.8, 1.4]] as Point[]).forEach((p, i) =>
    m.parts.push(ball(p, .25, 'orange', i ? '' : 'Haemoglobin')))
  m.links.push(link([-3.3, -4.2, 0], [3.3, -4.2, 0], 'grey', .05))
  m.parts.push(ball([0, -4.2, 0], .12, 'grey', 'About 7 µm'))
  return ex(m, 'Red blood cells carry oxygen.\nThe biconcave shape gives a large surface area for absorbing oxygen, and the thin centre lets it spread fast.\n' +
    'They have no nucleus, which leaves more room for haemoglobin.')
}

/** One villus of the small intestine, drawn as a see-through finger. */
export function villus(input: Request3d): Example {
  only(input)
  const m = model('Villus · small intestine')
  m.parts.push(part('box', [0, -3.6, 0], [7, .5, 3.2], 'grey', 'Gut wall'))
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4
    m.links.push(link([1.7 * Math.cos(a), -3.3, 1.7 * Math.sin(a)], [1.7 * Math.cos(a), 3, 1.7 * Math.sin(a)], 'green', .05))
  }
  for (const [y, r] of [[-2.6, 1.7], [-1, 1.7], [.6, 1.7], [2.2, 1.7], [3.3, 1.35], [3.8, .85], [4.1, .4]])
    m.parts.push(part('torus', [0, y, 0], [r, .06], 'green', y === 2.2 ? 'Thin wall' : '', [90, 0, 0]))
  m.parts.push(part('cylinder', [0, .2, 0], [.4, 6.4], 'yellow', 'Lacteal'))
  m.links.push(link([.9, -3.2, .6], [.9, 3.2, .6], 'red', .2), link([.9, 3.2, .6], [.9, 3.2, -.6], 'purple', .15),
    link([.9, 3.2, -.6], [.9, -3.2, -.6], 'blue', .2))
  for (const y of [-2, 0, 2]) m.links.push(link([.9, y, .6], [.9, y, -.6], 'purple', .08))
  m.parts.push(ball([.9, 1.2, .6], .2, 'red', 'Capillary'))
  ;([[2.9, 1.5, 0], [-2.8, .5, .8], [2.6, -1.5, -.6], [-2.6, 2.6, -.5]] as Point[]).forEach((p, i) =>
    m.parts.push(ball(p, .22, 'orange', i ? '' : 'Digested food')))
  return ex(m, 'Villi line the small intestine and give a huge surface area for absorbing digested food.\n' +
    'The wall is one cell thick, so food passes in quickly. A dense network of capillaries carries glucose and amino acids away.\n' +
    'The lacteal takes up fats.')
}

/** One alveolus ringed by a capillary, with the gases moving by diffusion. */
export function alveolus(input: Request3d): Example {
  only(input)
  const m = model('Alveolus · gas exchange')
  for (const turn of [0, 60, 120]) m.parts.push(part('torus', [0, 0, 0], [3.2, .05], 'grey', '', [0, turn, 0]))
  m.parts.push(part('torus', [0, 0, 0], [3.2, .05], 'grey', '', [90, 0, 0]), ball([0, 3.2, 0], .14, 'grey', 'Thin wall'))
  m.parts.push(part('torus', [0, 0, 0], [3.5, .3], 'red', 'Capillary', [60, 0, 0]))
  m.parts.push(part('cylinder', [0, 5.7, 0], [.7, 4.6], 'grey', 'Bronchiole'))
  m.parts.push(part('cone', [1.8, .9, 0], [.5, 1.3], 'orange', 'Oxygen', [0, 0, -90]),
    part('cone', [-1.8, -.9, 0], [.5, 1.3], 'purple', 'Carbon dioxide', [0, 0, -90]))
  m.parts.push(ball([0, 0, 0], .6, 'white', 'Air'))
  return ex(m, 'Oxygen diffuses from the air in the alveolus into the blood in the capillary.\nCarbon dioxide diffuses the other way, out of the blood.\n' +
    'The wall is one cell thick and the capillary is close, so diffusion is fast. Many alveoli give a large surface area.')
}

/** Eye cut from top to bottom, seen from the side; light enters on the right. */
export function eye(input: Request3d): Example {
  only(input)
  const m = model('Eye · side view')
  const arc = (cx: number, r: number, from: number, to: number, plane: 'xy' | 'xz', steps = 36) =>
    Array.from({ length: steps + 1 }, (_, i): Point => {
      const a = (from + (to - from) * i / steps) * Math.PI / 180
      return plane === 'xy' ? [cx + r * Math.cos(a), r * Math.sin(a), 0] : [cx + r * Math.cos(a), 0, r * Math.sin(a)]
    })
  path(m, arc(0, 4, 31, 329, 'xy'), 'grey', .09)
  path(m, arc(0, 4, 31, 329, 'xz', 24), 'grey', .07)
  path(m, arc(2.41, 2.29, -63.5, 63.5, 'xy', 14), 'blue', .12)
  m.parts.push(ball([4.7, 0, 0], .16, 'blue', 'Cornea'))
  path(m, arc(0, 3.7, 140, 220, 'xy', 12), 'red', .2)
  m.parts.push(ball([-3.7, 0, 0], .2, 'red', 'Retina'))
  m.parts.push(part('cylinder', [-5.1, -.8, 0], [.45, 2.4], 'yellow', 'Optic nerve', [0, 0, 90]))
  m.parts.push(part('capsule', [1.5, 0, 0], [.9, .3], 'blue', 'Lens'))
  m.parts.push(part('torus', [2.9, 0, 0], [1.3, .55], 'purple', 'Iris', [0, 90, 0]), ball([3, 0, 0], .12, 'black', 'Pupil'))
  return ex(m, 'Light passes through the cornea, the pupil and the lens, and is focused onto the retina.\n' +
    'The iris changes the size of the pupil to control how much light enters.\nThe retina has light-sensitive cells. The optic nerve carries the signal to the brain.')
}

export const biologyBuilders = { heart, leaf, neuron, rbc: redBloodCell, villus, alveolus, eye }

/** Plain-language asks for the biology templates, for use with no AI. */
export function bioRequest(q: string): Request3d | undefined {
  const s = q.toLowerCase()
  if (/\bred blood cells?\b|\berythrocytes?\b/.test(s)) return { template: 'rbc' }
  if (/\bheart\b/.test(s)) return { template: 'heart' }
  if (/\bleaf\b|\bleaves\b/.test(s)) return { template: 'leaf' }
  if (/\bneurones?\b|\bneurons?\b|\bnerve cell\b/.test(s)) return { template: 'neuron' }
  if (/\bvill(?:us|i)\b/.test(s)) return { template: 'villus' }
  if (/\balveol(?:us|i)\b/.test(s)) return { template: 'alveolus' }
  if (/\beye\b/.test(s)) return { template: 'eye' }
}
