// Removed 17 Dec: the sample student option in onboarding (Areeb: not allowed in the hackathon).
// From src/screens/Onboarding.tsx
  const useSample = () => {
    cue('tap')
    filing.remember()
    setFilingNow(true)
    setState(() => ({ ...sampleState(Date.now()), settings: saved }))
    filing.fileInto(SUBJECTS.map(x => x.id))
  }

            <button type="button" disabled={disabled} className="onb-link" onClick={useSample}>Use the sample student instead</button>
