// Removed 18 Dec 2026: every tester skipped this banner, it repeated onboarding, and it covered Add widget on scroll.
          {tips && lastMainPage === 'subjects' && (
            <ol className="tips" aria-label="How Alar works">
              <li><b>1</b><span>Make a subject and add your notes to it.</span></li>
              <li><b>2</b><span>Put homework and tests in <em>My work</em>. {s.settings.blobName} plans what to do first.</span></li>
              <li><b>3</b><span>Open a subject to ask {s.settings.blobName} on a board, or play the <em>Learn</em> levels.</span></li>
              <button type="button" className="bp-x" onClick={() => { localStorage.setItem('alar.tips.seen', '1'); setTips(false) }} aria-label="Hide tips"><Close /></button>
            </ol>
          )}
