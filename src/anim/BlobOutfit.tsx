import type { Ref } from 'react'
import { halfBridge, halfLens, itemFor, sides, type BlobLook } from '../lib/blobLook'

type OutfitProps = {
  look: BlobLook
  compact?: boolean
  faceRef?: Ref<SVGGElement>
  headRef?: Ref<SVGGElement>
}

export function BlobOutfit({ look, compact, faceRef, headRef }: OutfitProps) {
  const eyes = itemFor('eyes', look.eyes)
  const frames = itemFor('glasses', look.glasses)
  const hair = itemFor('hair', look.hair)
  const hat = itemFor('hat', look.hat)
  const extra = itemFor('extra', look.extra)
  const layered = !!(hat.art && hair.art)
  const eyeScale = frames.art && frames.id !== 'default' ? .85 : 1

  return (
    <g fill="none" stroke="#000" strokeWidth={compact ? 3.2 : 2.65} strokeLinecap="round" strokeLinejoin="round">
      <g ref={faceRef}>
        {sides.map(side => (
          <g key={side} transform={`translate(${side * (halfBridge + halfLens)} 0)`}>
            <g transform={side === 1 && frames.right === undefined ? 'scale(-1 1)' : undefined}>
              {side === 1 && frames.right !== undefined ? frames.right : frames.art}
            </g>
            <g stroke="white" strokeWidth={compact ? 4.2 : 3.85}>
              {frames.id !== 'visor' && <g transform={`scale(${-side * eyeScale} ${eyeScale})`}>{eyes.art}</g>}
            </g>
          </g>
        ))}
        {frames.bridge}
      </g>
      <g ref={headRef}>
        {extra.art}
        <g transform={layered ? 'translate(0 -1) scale(1 .86)' : undefined}>{hair.art}</g>
        <g transform={layered ? 'translate(0 -6)' : undefined}>{hat.art}</g>
      </g>
    </g>
  )
}
