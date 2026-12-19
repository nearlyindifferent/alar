  // Use sample subjects: Mathematics, Physics, Chemistry and Biology with their ready PDF notes and a few weeks of
  // pretend study (tests, marks, study time, shaky ideas), so every widget and report has something to show.
  const useSamples = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (busy || filingNow) return
    cue('tap')
    filing.remember(event.currentTarget)
    setFilingNow(true)
    setState(() => withSamples(sampleState(Date.now()), saved, mine))
    filing.fileInto(['math', 'phy', 'chem', 'bio']) // the same filing animation as a dropped file, then on to the last page
  }
            <button type="button" disabled={disabled} className="onb-go onb-sample" onClick={useSamples}>Try with sample subjects<Arrow /></button>
            <p className="onb-fine">Adds Maths, Physics, Chemistry and Biology notes to try. Your own subjects stay.</p>
