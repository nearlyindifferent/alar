// Removed 18 Dec 2026: the old sidebar top (Learn row, Sources header, Add sources / Create note buttons, Sample notes list, permanent search). Replaced by a compact header.
      <div className="ws-subj" style={{ color: accent(sub.color) }}><FileGlyph kind="folder" /><b>{sub.name}</b></div>

      <button type="button" className={`sb-row ws-learn ${learning ? 'on' : ''}`} onClick={onLearn}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8z" /></svg>
        <span className="grow">Learn</span>
        <svg className="ws-learn-chevron" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M9 18l6-6-6-6" />
        </svg>
      </button>

      <div className="src-head">
        <span className="src-head-label">Sources</span>
        {allNotes.length > 0 && <span className="src-head-count">{allNotes.length}</span>}
      </div>

      <input
        ref={fileRef}
        type="file"
        accept=".pdf,.txt,.md,image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) onAddFile?.(f)
          e.target.value = ''
        }}
      />

      <div className="src-actions">
        <button
          type="button"
          className="src-btn"
          onClick={() => fileRef.current?.click()}
          title="Add a PDF, photo or text file"
        >
          <PlusIcon size={14} />
          <span>Add sources</span>
        </button>
        <button
          type="button"
          className="src-btn"
          onClick={(e) => onOpen(addNote(subjectId), e.currentTarget)}
        >
          <PlusIcon size={14} />
          <span>Create note</span>
        </button>
      </div>

      <button type="button" className="src-library-toggle" aria-expanded={library} onClick={() => setLibrary((v) => !v)}>
        {library ? 'Hide sample notes' : 'Sample notes'}
      </button>
      {library && (() => {
        const left = libraryFor(sub.name).filter((n) => !allNotes.some((x) => x.title === n.title))
        return left.length ? (
          <ul className="src-library" aria-label="Sample notes">
            {left.map((n) => (
              <li key={n.title}>
                <button type="button" onClick={(e) => {
                  setLibrary(false)
                  onOpen(addSource(subjectId, { title: n.title, kind: 'pdf', text: n.text, doc: libraryPdf(n) }), e.currentTarget)
                }}>
                  <b>{n.title}</b><span>{n.subject} · notes and practice questions</span>
                </button>
              </li>
            ))}
          </ul>
        ) : <p className="src-library-empty">All the sample notes are already here.</p>
      })()}

      <div className="src-search-wrap">
        <SearchIcon />
        <input className="sb-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search sources" aria-label="Search sources" />
        {q && (
          <button type="button" className="src-search-clear" onClick={() => setQ('')} aria-label="Clear search">×</button>
        )}
      </div>

// Removed 18 Dec 2026: the big Learn button in the sidebar. Learn now opens from the + and @ menus as its own tab.
      <button type="button" className={`ws-learn ${learning ? 'on' : ''}`} onClick={onLearn}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8z" /></svg>
        <span className="grow"><b>Learn</b><small>Levels and quizzes from your notes</small></span>
        <svg className="ws-learn-chevron" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M9 18l6-6-6-6" />
        </svg>
      </button>

// Removed 18 Dec 2026: the three suggestion chips above the board ask bar (the @ menu replaces them; they collided with the tools on iPad and phone).
              : ['Explain this board', 'Quiz me on this', 'Check my working'].map((c) => <button key={c} className="chip" onClick={() => void ask(c)}>{c}</button>)}
