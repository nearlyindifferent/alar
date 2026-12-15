import { Component, createRef, type ReactNode } from 'react'
import { centre, offset, panelDuration, play, reduced, stagger } from './motion'

function box(el: HTMLElement) {
  return { el, rect: el.getBoundingClientRect() }
}
type Box = ReturnType<typeof box>

// Only the outgoing pixels survive the commit. Keep them outside flex layout,
// clipped to their old scrollport and out of hit testing and the focus order.
function depart({ el, rect }: Box, frames: Keyframe[], duration: number, port?: DOMRect) {
  const layer = document.createElement('div')
  layer.className = 'motion-exit'
  layer.inert = true
  if (port) layer.style.clipPath = `inset(${port.top}px ${innerWidth - port.right}px ${innerHeight - port.bottom}px ${port.left}px)`
  if (el.matches('.sb-list')) layer.style.zIndex = '5'
  Object.assign(el.style, { position: 'absolute', margin: '0', left: `${rect.x}px`, top: `${rect.y}px`,
    width: `${rect.width}px`, height: `${rect.height}px` })
  layer.append(el)
  document.body.append(layer)
  const animation = play(el, frames, duration)
  animation.onfinish = animation.oncancel = () => layer.remove()
}

// Invert the flex change for one frame. Counter-scale the contents along
// the same curve so text and Blob don't stretch with the white card.
function resize({ el, rect }: Box) {
  const next = el.getBoundingClientRect()
  if (!next.width || !next.height || rect.width === next.width && rect.x === next.x && rect.height === next.height) return
  const sx = rect.width / next.width, sy = rect.height / next.height
  play(el, [{ transform: `${offset(rect, next)} scale(${sx},${sy})` }, { transform: 'none' }], panelDuration).id = 'resize'
  if (sx === 1 && sy === 1) return
  const inverse = Array.from({ length: 13 }, (_, i) => {
    const t = 1 - i / 12
    return { transform: `scale(${1 / (1 + (sx - 1) * t)},${1 / (1 + (sy - 1) * t)})`, composite: 'add' as const }
  })
  for (const child of el.children) play(child, inverse, panelDuration).id = 'resize'
}

const folded = { clipPath: 'inset(0 100% 0 0 round 12px)', opacity: 0 }
const full = { clipPath: 'inset(0 0% 0 0 round 12px)', opacity: 1 }
const card = { transform: 'none', opacity: 1 }
function atButton(button: DOMRect, panel: DOMRect) {
  return { transform: `${offset(button, panel)} scale(${button.width / panel.width},${button.height / panel.height})`, opacity: 0 }
}

type Props = { side: boolean; split: boolean; tabs: string[]; subject: string; pick: boolean; children: ReactNode }

// Snapshot just before React commits, including closes caused by changing
// notes, starting a chat or auto-hiding the sidebar on a phone.
export class MotionHome extends Component<Props> {
  private root = createRef<HTMLDivElement>()

  getSnapshotBeforeUpdate(prev: Props) {
    const root = this.root.current!
    const { side, split, tabs, subject, pick } = this.props
    const layout = side !== prev.side || split !== prev.split
    if ((!layout && tabs === prev.tabs && subject === prev.subject && pick === prev.pick) || reduced()) return null
    const panels = layout ? Array.from(root.querySelectorAll<HTMLElement>('.stage, .side-btn'), box) : []
    const list = root.querySelector<HTMLElement>('.sb-list')
    return {
      panels,
      origin: split && !prev.split ? root.querySelector('main .split-btn')?.getBoundingClientRect() : null,
      tabs: tabs !== prev.tabs ? Array.from(root.querySelectorAll<HTMLElement>('.tab'), box) : null,
      port: root.querySelector('.tabs')?.getBoundingClientRect(),
      list: subject !== prev.subject && list ? box(list) : null,
      picking: pick && !prev.pick,
    }
  }

  componentDidUpdate(_prev: Props, _state: unknown, before: ReturnType<MotionHome['getSnapshotBeforeUpdate']>) {
    if (!before) return
    const root = this.root.current!
    // A second toggle can arrive mid-flight. Measure the new destination
    // without the first transform, starting from the captured visual bounds.
    if (before.panels.length) {
      for (const a of root.getAnimations({ subtree: true })) if (a.id === 'resize') a.cancel()
    }
    const menu = root.querySelector<HTMLElement>('.sb-pick')
    if (before.picking && menu) {
      const button = centre(root.querySelector('.sb-subject')!.getBoundingClientRect())
      const rect = menu.getBoundingClientRect()
      menu.style.transformOrigin = `${button.x - rect.x}px ${button.y - rect.y}px`
      play(menu, [{ opacity: 0, transform: 'scale(.84,.25)' }, card], 440)
      stagger(menu.children, 90)
    }
    if (before.list) {
      const list = root.querySelector('.sb-list')!
      depart(before.list, [card, { transform: 'translateX(-32px)', opacity: 0 }], 320, before.list.rect)
      play(list, [{ transform: 'translateX(32px)', opacity: 0 }, card], 380, 150)
    }
    if (before.tabs) {
      const tabs = root.querySelectorAll<HTMLElement>('.tab')
      for (const tab of before.tabs) {
        if (!tab.el.isConnected) depart(tab, [full, folded], 340, before.port)
        else if (!before.panels.length) {
          const dx = tab.rect.x - tab.el.getBoundingClientRect().x
          if (dx) play(tab.el, [{ transform: `translateX(${dx}px)` }, { transform: 'none' }], 380)
        }
      }
      for (const tab of tabs) {
        if (!before.tabs.some(t => t.el === tab)) play(tab, [folded, full], 420)
      }
    }
    const split = root.querySelector('.side-card')
    if (before.origin && split?.clientWidth) {
      play(split, [atButton(before.origin, split.getBoundingClientRect()), card], panelDuration)
    }
    const target = root.querySelector('main .split-btn')?.getBoundingClientRect()
    for (const panel of before.panels) {
      if (panel.el.isConnected) resize(panel)
      else if (panel.rect.width) {
        depart(panel, [card, target ? atButton(target, panel.rect) : { opacity: 0, transform: 'scale(.92)' }], 480)
      }
    }
  }

  render() {
    return <div ref={this.root} className={`home ${this.props.side ? 'side-open' : ''}`}>{this.props.children}</div>
  }
}
