import type { Mood } from '../lib/blob'

/** Blob, drawn from brand/mascot-blob.png: blue body, two dot arms, black glasses, ^ ^ eyes. */
export function Mascot({ mood = 'idle', size = 120, color = 'var(--accent)' }: { mood?: Mood; size?: number; color?: string }) {
  return (
    <svg className={`mascot ${mood}`} viewBox="0 0 200 120" width={size} height={(size * 120) / 200} aria-label="Blob">
      <g className="body">
        <path
          fill={color}
          d="M100 14c24 0 37 15 43 29 3 6 9 12 15 12 2 0 3-1 4-2 3-4 8-7 14-7 9 0 16 7 16 16s-7 16-16 16c-6 0-11-3-14-7-1-1-2-2-4-2-6 0-12 6-15 12-6 14-19 29-43 29S63 95 57 81c-3-6-9-12-15-12-2 0-3 1-4 2-3 4-8 7-14 7-9 0-16-7-16-16s7-16 16-16c6 0 11 3 14 7 1 1 2 2 4 2 6 0 12-6 15-12 6-14 19-29 43-29z"
        />
        <g fill="none" stroke="#000" strokeWidth="5">
          <rect x="66" y="40" width="30" height="38" rx="10" />
          <rect x="104" y="40" width="30" height="38" rx="10" />
          <path d="M96 58h8" />
        </g>
        <g className="eyes" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M74 63l7-8 7 8" />
          <path d="M112 63l7-8 7 8" />
        </g>
        <g className="dots" fill="#fff">
          <circle cx="76" cy="59" r="3" />
          <circle cx="81" cy="59" r="3" />
          <circle cx="86" cy="59" r="3" />
          <circle cx="114" cy="59" r="3" />
          <circle cx="119" cy="59" r="3" />
          <circle cx="124" cy="59" r="3" />
        </g>
      </g>
    </svg>
  )
}
