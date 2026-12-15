type Props = { kind: 'file'; height?: number } | { kind: 'folder' }

export function FileGlyph(props: Props) {
  if (props.kind === 'file') {
    const height = props.height ?? 20
    // Same 19.5 × 27.6 frame, corner radius and pen as one of Blob's lenses.
    return (
      <svg className="file-glyph" aria-hidden width={height * .75} height={height} viewBox="0 0 24 32"
        fill="#fff" stroke="#000" strokeWidth="2.65" strokeLinejoin="round">
        <path d="M2.25 8.7a6.5 6.5 0 0 1 6.5-6.5h2.5q1.75 0 3 1.25l6.25 6.25q1.25 1.25 1.25 3v10.6a6.5 6.5 0 0 1-6.5 6.5h-6.5a6.5 6.5 0 0 1-6.5-6.5Z" />
        <path d="M12.75 2.5v4.2a4.5 4.5 0 0 0 4.5 4.5h4.2" fill="none" />
      </svg>
    )
  }

  return (
    <svg aria-hidden viewBox="0 0 100 80" fill="currentColor" overflow="visible">
      <path className="filing-back" d="M2 25Q2 3 24 3H34C47 3 47 18 60 18H77Q98 18 98 39V56Q98 77 77 77H23Q2 77 2 56Z" />
      <g transform="translate(30.5 21)">
        <g className="filing-paper"><FileGlyph kind="file" height={52} /></g>
      </g>
      <rect className="filing-lid" x="20" y="18" width="60" height="56" rx="10" />
    </svg>
  )
}
