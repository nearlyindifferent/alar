// Removed 19 Dec: the page ask bar's + menu repeated the start chips; Practice questions moved to the Plan panel and boards.
  const [picking, setPicking] = useState(false)
  const closePick = useCallback(() => setPicking(false), [])
  useCloseOnOutside(picking, closePick, '.plus-pick')

    ['Practice questions', `Write 5 practice questions on ${topic} in ${subjectName}, with short answers in their own section at the end.`],

          <span className="focus-pick plus-pick">
            <button type="button" className={`board-voice ${picking ? 'on' : ''}`} onClick={() => setPicking(!picking)} aria-expanded={picking} aria-label="More" title={`Ask ${blobName} to write`}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden><path d="M12 5v14M5 12h14" /></svg>
            </button>
            {picking && (
              <span className="plus-menu" role="menu">
                <small>{blobName} writes on this page</small>
                {starts.map(([label, prompt]) => <button key={label} type="button" role="menuitem" className="plus-toggle" onClick={() => void ask(prompt)}>{label}</button>)}
              </span>
            )}
          </span>
