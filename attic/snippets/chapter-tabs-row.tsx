// Removed 17 Dec 2026: Areeb found the chapter tab row confusing next to the chapter list. Lived at the top of .sb-list in Sources (SubjectPage.tsx), with a `tab` state that filtered chapterGroups; CSS .chapter-tabs in sources.css.
        {chapters.length > 1 && !query && (
          <div className="chapter-tabs" role="tablist" aria-label="Chapters">
            <button type="button" role="tab" aria-selected={!activeTab} onClick={() => setTab(null)}>All</button>
            {chapters.map((c) => (
              <button key={c} type="button" role="tab" aria-selected={activeTab === c} title={c} onClick={() => setTab(c)}>
                {markOf(c)}
                <span>{shortChapterName(c)}</span>
              </button>
            ))}
          </div>
        )}

/* CSS from sources.css
/* Chapter tabs: one row along the top of the list; a tab shows only that chapter. */
.chapter-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 2px 2px 10px;
}
.chapter-tabs button {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 160px;
  padding: 6px 12px;
  border: 1.5px solid var(--line);
  border-radius: 999px;
  background: var(--paper);
  color: var(--ink-2);
  font: inherit;
  font-size: 13px;
  cursor: pointer;
  transition: border-color 150ms ease, color 150ms ease, background-color 150ms ease;
}
.chapter-tabs button span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.chapter-tabs button:hover { color: var(--ink); }
.chapter-tabs button[aria-selected="true"] { background: var(--ink); border-color: var(--ink); color: var(--paper); }
.chapter-tabs button[aria-selected="true"] .chapter-mark { color: var(--paper) !important; }
*/
