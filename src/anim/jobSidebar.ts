import type { Proposal } from '../lib/organise'
import { centre } from './motion'
import { move } from './startMotion'

function rows(side: Element | null, selector: string, attr: string) {
  const list = side?.querySelectorAll<HTMLElement>(selector)
  return new Map(Array.from(list ?? [], el => [el.getAttribute(attr)!, { el, rect: el.getBoundingClientRect() }]))
}

function read(side: Element | null, plan: Element | null) {
  return {
    tasks: rows(plan, '[data-task]', 'data-task'),
    heads: rows(side, '.src-group:not(.src-group-other)', 'aria-label'),
    notes: rows(side, '[data-source]', 'data-source'),
  }
}

// Measure before the real store change, then compare by id. This includes
// revision sessions and skips events placed in another subject.
export function snapshot(board: HTMLElement) {
  const ws = board.closest('.ws')
  const side = ws?.querySelector<HTMLElement>('.ws-side:not(.is-closed)') ?? null
  // Coming up (the tasks a calendar job adds) lives in the Plan panel on the right, when it is open.
  const plan = ws?.querySelector<HTMLElement>('.ws-plan.is-open .plan-in') ?? null
  const before = read(side, plan)
  const due = () => plan?.querySelector<HTMLElement>('.plan-due .src-due-list, .plan-due .src-due-empty')
  const height = due()?.offsetHeight
  return (proposal: Proposal, undo: boolean, origin: { x: number; y: number }, step: number, duration: number) => {
    const after = read(side, plan)
    const animations: Animation[] = []
    const run = (...args: Parameters<typeof move>) => {
      const a = move(...args)
      animations.push(a)
      return a
    }
    const out = { opacity: 0, transform: 'translateX(24px) scale(.95)' }
    const here = { opacity: 1, transform: 'none' }
    if (undo) {
      let i = 0
      for (const [box, key] of [[plan, 'tasks'], [side, 'heads']] as const) {
        if (!box) continue
        const panel = box.getBoundingClientRect()
        const scale = box.offsetWidth / panel.width
        for (const [id, { el, rect }] of before[key]) {
          if (after[key].has(id) || rect.top > panel.bottom || rect.bottom < panel.top) continue
          const copy = el.cloneNode(true) as HTMLElement
          copy.inert = true
          copy.removeAttribute('data-task')
          copy.querySelector('.src-group-body')?.remove()
          Object.assign(copy.style, { position: 'absolute', pointerEvents: 'none', zIndex: 1,
            top: (rect.top - panel.top) * scale + box.scrollTop + 'px', left: (rect.left - panel.left) * scale + 'px',
            width: rect.width * scale + 'px', background: 'var(--paper)' })
          box.append(copy)
          const exit = run(copy, [here, out], 230, Math.min(i++ * 44, 270), 'ease-in', 'both')
          exit.onfinish = exit.oncancel = () => copy.remove()
        }
      }
    }

    if (proposal.what === 'calendar') {
      const block = due()
      if (block && height && height !== block.offsetHeight) {
        run(block, [{ height: height + 'px', overflow: 'clip' }, { height: block.offsetHeight + 'px', overflow: 'clip' }],
          undo ? 320 : 660, undo ? 120 : duration - 870, 'ease-in-out')
        if (block.classList.contains('src-due-empty')) run(block, [{ opacity: 0 }, { opacity: 1 }], 200, 280)
      }
      const added = [...after.tasks].filter(([id]) => !before.tasks.has(id))
      added.forEach(([, { el }], i) => run(el, [out, here], 320, (undo ? 160 : duration - 820) + i * Math.min(115, 460 / added.length)))
      for (const [id, { el, rect }] of after.tasks) {
        const old = before.tasks.get(id)
        if (old && old.rect.y !== rect.y) run(el, [{ transform: `translateY(${old.rect.y - rect.y}px)` }, here], 330, undo ? 160 : duration - 900)
      }
      return animations
    }

    // A plan: one ball per step flies from Blob into the Plan panel (or its button when it is shut), and each row arrives.
    if (proposal.what === 'plan') {
      const panel = document.querySelector<HTMLElement>('.ws-plan.is-open')
      if (!undo) proposal.study.steps.forEach(({ id }, i) => {
        const row = panel?.querySelector<HTMLElement>(`[data-step="${CSS.escape(id)}"]`)
        const target = (row ?? document.querySelector('.plan-btn'))?.getBoundingClientRect()
        const land = ball(target && { x: target.left + 18, y: target.top + target.height / 2 }, 140 + step * i)
        if (row) run(row, [{ opacity: 0, transform: 'translateX(18px) scale(.96)' }, here], 380, land, 'cubic-bezier(0.2, 1.15, 0.3, 1)')
      })
      return animations
    }
    function ball(target: { x: number; y: number } | undefined, delay: number) {
      const x = (target?.x ?? 0) - origin.x
      const y = Math.max(25, Math.min(innerHeight - 24, target?.y ?? origin.y)) - origin.y
      const ball = document.createElement('i')
      ball.setAttribute('aria-hidden', 'true')
      ball.className = 'chapter-ball'
      Object.assign(ball.style, { position: 'fixed', zIndex: 20, pointerEvents: 'none', background: '#141414',
        borderRadius: '50%', width: '16px', height: '16px', left: origin.x - 8 + 'px', top: origin.y - 8 + 'px' })
      document.body.append(ball)
      const arc = Array.from({ length: 19 }, (_, j) => {
        const t = j / 18
        const height = Math.min(85, origin.y * .4)
        return { transform: `translate(${x * t}px,${y * t - height * Math.sin(t * Math.PI)}px) scale(${Math.min(1, t * 7)})` }
      })
      const flight = run(ball, arc, 565, delay, 'cubic-bezier(.36,.05,.54,1)')
      flight.onfinish = flight.oncancel = () => ball.remove()
      return delay + 560
    }

    const chapters = proposal.plan.chapters
    if (!undo) chapters.forEach(({ name }, i) => {
      const group = after.heads.get(name)?.el
      const head = group?.querySelector('.src-group-head')
      const land = ball(head ? centre(head.getBoundingClientRect()) : undefined, 140 + step * i)
      if (!head || !group) return
      if (!before.heads.has(name)) run(group, [{ opacity: 0 }, { opacity: 1 }], 70, land - 45)
      run(head, [
        { clipPath: 'inset(22% calc(50% - 8px) round 18px)', backgroundColor: '#141414' },
        { clipPath: 'inset(0 0% round 18px)', backgroundColor: '#e9e9e7', offset: .55 },
        { clipPath: 'inset(0 0% round 18px)', backgroundColor: 'transparent' },
      ], 510, land)
      Array.from(head.children).forEach(child => run(child, [{ opacity: 0 }, { opacity: 1 }], 160, land + 60))
    })
    const notes = [...after.notes].filter(([id]) => chapters.some(c => c.ids.includes(id)))
    notes.forEach(([id, { el, rect }], i) => {
      const from = before.notes.get(id)?.rect
      const dy = Math.max(-18, Math.min(18, (from?.top ?? rect.top) - rect.top))
      const start = undo ? 110 : 880 + step * (chapters.length - 1)
      run(el, [{ opacity: 0, transform: `translate(28px,${dy}px)` }, here], 370, start + i * Math.min(68, 310 / notes.length))
    })
    return animations
  }
}
